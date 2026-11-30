using HelpDesk.Data;
using HelpDesk.Models;
using HelpDesk.Models.Enums;
using HelpDesk.Services;
using HelpDesk.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Controllers;

[Authorize(Roles = "Utilisateur")]
public class ReclamationController : Controller
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly IRequestAttachmentService _attachmentService;

    public ReclamationController(
        AppDbContext context,
        UserManager<ApplicationUser> userManager,
        IRequestAttachmentService attachmentService)
    {
        _context = context;
        _userManager = userManager;
        _attachmentService = attachmentService;
    }

    // GET: /Reclamation
    public async Task<IActionResult> Index()
    {
        var userId = _userManager.GetUserId(User);

        var complaints = await _context.Reclamations
            .AsNoTracking()
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return View(complaints);
    }

    // GET: /Reclamation/Create
    public IActionResult Create()
    {
        return View(new ReclamationViewModel());
    }

    // POST: /Reclamation/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(ReclamationViewModel model)
    {
        if (!ModelState.IsValid)
        {
            return View(model);
        }

        string? screenshotPath;
        try
        {
            screenshotPath = await _attachmentService.SaveScreenshotAsync(model.Screenshot);
        }
        catch (InvalidDataException error)
        {
            ModelState.AddModelError(nameof(model.Screenshot), error.Message);
            return View(model);
        }

        var userId = _userManager.GetUserId(User);
        if (userId is null)
        {
            await _attachmentService.DeleteAsync(screenshotPath);
            return Challenge();
        }

        var complaint = new Reclamation
        {
            Code = await GenerateCodeAsync(),
            Titre = model.Titre.Trim(),
            Type = model.Type.Trim(),
            Description = model.Description.Trim(),
            Logs = string.IsNullOrWhiteSpace(model.Logs) ? null : model.Logs.Trim(),
            ScreenshotPath = screenshotPath,
            Status = ReclamationStatus.PasEncoreTraitee,
            UserId = userId,
            CreatedAt = DateTime.UtcNow
        };

        _context.Reclamations.Add(complaint);

        try
        {
            await _context.SaveChangesAsync();
        }
        catch (DbUpdateException)
        {
            _context.Entry(complaint).State = EntityState.Detached;
            await _attachmentService.DeleteAsync(screenshotPath);
            ModelState.AddModelError(string.Empty,
                "Une erreur est survenue lors de la création de la réclamation. Veuillez réessayer.");
            return View(model);
        }

        TempData["CreatedRequestCode"] = complaint.Code;
        TempData["SuccessMessage"] = $"Votre demande {complaint.Code} a été créée avec succès.";
        return RedirectToAction(nameof(Index));
    }

    // GET: /Reclamation/Details/5
    public async Task<IActionResult> Details(int id)
    {
        var userId = _userManager.GetUserId(User);

        var complaint = await _context.Reclamations
            .AsNoTracking()
            .Include(r => r.User)
            .Include(r => r.Technician)
            .Include(r => r.CorrectiveActions)
                .ThenInclude(c => c.Technician)
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);

        if (complaint is null)
        {
            return NotFound();
        }

        return View(complaint);
    }

    // GET: /Reclamation/Edit/5
    public async Task<IActionResult> Edit(int id)
    {
        var complaint = await GetOwnedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.PasEncoreTraitee)
        {
            TempData["ErrorMessage"] =
                "Cette réclamation est déjà en cours de traitement et ne peut plus être modifiée.";
            return RedirectToAction(nameof(Index));
        }

        var model = new ReclamationViewModel
        {
            Id = complaint.Id,
            Code = complaint.Code,
            Status = complaint.Status,
            Titre = complaint.Titre,
            Type = complaint.Type,
            Description = complaint.Description
        };

        return View(model);
    }

    // POST: /Reclamation/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(ReclamationViewModel model)
    {
        if (!ModelState.IsValid)
        {
            return View(model);
        }

        var complaint = await GetOwnedComplaintAsync(model.Id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.PasEncoreTraitee)
        {
            TempData["ErrorMessage"] =
                "Cette réclamation est déjà en cours de traitement et ne peut plus être modifiée.";
            return RedirectToAction(nameof(Index));
        }

        complaint.Titre = model.Titre.Trim();
        complaint.Type = model.Type.Trim();
        complaint.Description = model.Description.Trim();
        complaint.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = $"La réclamation {complaint.Code} a été mise à jour.";
        return RedirectToAction(nameof(Index));
    }

    // POST: /Reclamation/Delete/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Delete(int id)
    {
        var complaint = await GetOwnedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.PasEncoreTraitee)
        {
            TempData["ErrorMessage"] =
                "Seules les réclamations pas encore traitées peuvent être supprimées.";
            return RedirectToAction(nameof(Index));
        }

        var code = complaint.Code;
        var screenshotPath = complaint.ScreenshotPath;
        _context.Reclamations.Remove(complaint);
        await _context.SaveChangesAsync();
        await _attachmentService.DeleteAsync(screenshotPath);

        TempData["SuccessMessage"] = $"La réclamation {code} a été supprimée.";
        return RedirectToAction(nameof(Index));
    }

    // POST: /Reclamation/Approve/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Approve(int id)
    {
        return await ChangeApprovalAsync(id, approved: true);
    }

    // POST: /Reclamation/Reject/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Reject(int id)
    {
        return await ChangeApprovalAsync(id, approved: false);
    }

    private async Task<IActionResult> ChangeApprovalAsync(int id, bool approved)
    {
        var complaint = await GetOwnedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.Resolue)
        {
            TempData["ErrorMessage"] =
                "Seules les réclamations résolues peuvent être approuvées ou rejetées.";
            return RedirectToAction(nameof(Index));
        }

        complaint.IsApproved = approved;
        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = approved
            ? $"La réclamation {complaint.Code} a été approuvée."
            : $"La réclamation {complaint.Code} a été rejetée.";

        return RedirectToAction(nameof(Details), new { id });
    }

    private async Task<Reclamation?> GetOwnedComplaintAsync(int id, bool asNoTracking = false)
    {
        var userId = _userManager.GetUserId(User);

        var query = _context.Reclamations.Where(r => r.Id == id && r.UserId == userId);
        if (asNoTracking)
        {
            query = query.AsNoTracking();
        }

        return await query.FirstOrDefaultAsync();
    }

    private async Task<string> GenerateCodeAsync()
    {
        var year = DateTime.UtcNow.Year;
        var prefix = $"HD-{year}-";

        var lastCode = await _context.Reclamations
            .AsNoTracking()
            .Where(r => r.Code.StartsWith(prefix))
            .OrderByDescending(r => r.Code)
            .Select(r => r.Code)
            .FirstOrDefaultAsync();

        var sequence = 1;
        if (!string.IsNullOrWhiteSpace(lastCode)
            && int.TryParse(lastCode.Substring(prefix.Length), out var lastSequence))
        {
            sequence = lastSequence + 1;
        }

        return $"{prefix}{sequence:000}";
    }
}
