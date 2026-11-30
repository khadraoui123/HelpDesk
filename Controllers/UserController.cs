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
public class UserController : Controller
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly INotificationService _notificationService;
    private readonly IRequestAttachmentService _attachmentService;

    public UserController(
        AppDbContext context,
        UserManager<ApplicationUser> userManager,
        INotificationService notificationService,
        IRequestAttachmentService attachmentService)
    {
        _context = context;
        _userManager = userManager;
        _notificationService = notificationService;
        _attachmentService = attachmentService;
    }

    // GET: /User/Dashboard
    [HttpGet]
    public async Task<IActionResult> Dashboard()
    {
        var userId = _userManager.GetUserId(User);
        var complaints = _context.Reclamations
            .AsNoTracking()
            .Where(r => r.UserId == userId);

        // Group once in SQL, then reuse the grouped counts for the cards and the chart.
        var statusCounts = await complaints
            .GroupBy(r => r.Status)
            .Select(g => new
            {
                Status = g.Key,
                Count = g.Count()
            })
            .OrderBy(row => row.Status)
            .ToListAsync();

        int CountFor(ReclamationStatus status) =>
            statusCounts.FirstOrDefault(row => row.Status == status)?.Count ?? 0;

        var model = new UserDashboardViewModel
        {
            Total = statusCounts.Sum(row => row.Count),
            PasEncoreTraitee = CountFor(ReclamationStatus.PasEncoreTraitee),
            EnCours = CountFor(ReclamationStatus.EnCoursDeTraitement),
            Resolue = CountFor(ReclamationStatus.Resolue),
            PasDeSolution = CountFor(ReclamationStatus.PasDeSolution),
            Approuvee = CountFor(ReclamationStatus.Approuvee),
            Desapprouvee = CountFor(ReclamationStatus.Desapprouvee),
            Cloturee = CountFor(ReclamationStatus.Cloturee),
            StatusChartData = statusCounts
                .Select(row => new ChartDataPoint
                {
                    Label = GetStatusLabel(row.Status),
                    Value = row.Count
                })
                .ToList(),
            RecentComplaints = await complaints
                .Include(r => r.Technician)
                .OrderByDescending(r => r.CreatedAt)
                .Take(5)
                .ToListAsync()
        };

        return View(model);
    }

    // GET: /User/MyReclamations
    [HttpGet]
    public async Task<IActionResult> MyReclamations()
    {
        var userId = _userManager.GetUserId(User);

        var complaints = await _context.Reclamations
            .AsNoTracking()
            .Include(r => r.Technician)
            .Where(r => r.UserId == userId)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        return View(complaints);
    }

    // GET: /User/Create
    [HttpGet]
    public IActionResult Create()
    {
        return View(new ReclamationCreateViewModel());
    }

    // POST: /User/Create
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Create(ReclamationCreateViewModel model)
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

        // Notify every technician that a new complaint is waiting for assignment.
        var technicians = await _userManager.GetUsersInRoleAsync("Technicien");
        if (technicians.Count > 0)
        {
            var link = Url.Action("Details", "Technician", new { id = complaint.Id })
                       ?? $"/Technician/Details/{complaint.Id}";

            await Task.WhenAll(technicians.Select(technician =>
                _notificationService.SendNotificationAsync(
                    technician.Id,
                    $"Nouvelle réclamation {complaint.Code} : {complaint.Titre}",
                    link)));
        }

        TempData["CreatedRequestCode"] = complaint.Code;
        TempData["SuccessMessage"] = $"Votre demande {complaint.Code} a été créée avec succès.";
        return RedirectToAction(nameof(MyReclamations));
    }

    // GET: /User/Edit/5
    [HttpGet]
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
                "Cette réclamation est déjà traitée et ne peut plus être modifiée.";
            return RedirectToAction(nameof(MyReclamations));
        }

        var model = new ReclamationCreateViewModel
        {
            Id = complaint.Id,
            Titre = complaint.Titre,
            Type = complaint.Type,
            Description = complaint.Description
        };

        return View(model);
    }

    // POST: /User/Edit/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Edit(ReclamationCreateViewModel model)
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
                "Cette réclamation est déjà traitée et ne peut plus être modifiée.";
            return RedirectToAction(nameof(MyReclamations));
        }

        complaint.Titre = model.Titre.Trim();
        complaint.Type = model.Type.Trim();
        complaint.Description = model.Description.Trim();
        complaint.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = $"La réclamation {complaint.Code} a été mise à jour.";
        return RedirectToAction(nameof(MyReclamations));
    }

    // POST: /User/Delete/5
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
            return RedirectToAction(nameof(MyReclamations));
        }

        var code = complaint.Code;
        var screenshotPath = complaint.ScreenshotPath;
        _context.Reclamations.Remove(complaint);
        await _context.SaveChangesAsync();
        await _attachmentService.DeleteAsync(screenshotPath);

        TempData["SuccessMessage"] = $"La réclamation {code} a été supprimée.";
        return RedirectToAction(nameof(MyReclamations));
    }

    // GET: /User/Details/5
    [HttpGet]
    public async Task<IActionResult> Details(int id)
    {
        var userId = _userManager.GetUserId(User);

        var complaint = await _context.Reclamations
            .AsNoTracking()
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

    // POST: /User/Rate/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Rate(int id, int rating, string? ratingComment)
    {
        var userId = _userManager.GetUserId(User);
        if (userId is null)
        {
            return Challenge();
        }

        if (rating < 1 || rating > 5)
        {
            TempData["ErrorMessage"] = "Veuillez sélectionner une note entre 1 et 5 étoiles.";
            return RedirectToAction(nameof(Details), new { id });
        }

        var complaint = await _context.Reclamations
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);

        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.Cloturee)
        {
            TempData["ErrorMessage"] =
                "Vous ne pouvez évaluer qu'une réclamation clôturée.";
            return RedirectToAction(nameof(Details), new { id });
        }

        if (complaint.Rating.HasValue)
        {
            TempData["ErrorMessage"] = "Cette réclamation a déjà été évaluée.";
            return RedirectToAction(nameof(Details), new { id });
        }

        var comment = string.IsNullOrWhiteSpace(ratingComment)
            ? null
            : ratingComment.Trim();
        if (comment is not null && comment.Length > 1000)
        {
            comment = comment[..1000];
        }

        complaint.Rating = rating;
        complaint.RatingComment = comment;
        complaint.UpdatedAt = DateTime.UtcNow;

        if (!string.IsNullOrWhiteSpace(complaint.TechnicianId))
        {
            var technicianRatings = await _context.Reclamations
                .AsNoTracking()
                .Where(r => r.TechnicianId == complaint.TechnicianId && r.Rating != null)
                .Select(r => r.Rating!.Value)
                .ToListAsync();

            // The current rating is not saved yet, so include it in the average manually.
            technicianRatings.Add(rating);

            var technician = await _userManager.FindByIdAsync(complaint.TechnicianId);
            if (technician is not null)
            {
                technician.AverageRating = Math.Round(technicianRatings.Average(), 2);
                await _userManager.UpdateAsync(technician);
            }
        }

        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = "Merci, votre évaluation a été enregistrée.";
        return RedirectToAction(nameof(Details), new { id });
    }

    // POST: /User/Approve/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Approve(int id)
    {
        return await ChangeSolutionStatusAsync(id, approved: true);
    }

    // POST: /User/Reject/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Reject(int id)
    {
        return await ChangeSolutionStatusAsync(id, approved: false);
    }

    private async Task<IActionResult> ChangeSolutionStatusAsync(int id, bool approved)
    {
        var complaint = await GetOwnedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.Status != ReclamationStatus.Resolue)
        {
            TempData["ErrorMessage"] =
                "Vous ne pouvez statuer que sur une réclamation résolue.";
            return RedirectToAction(nameof(MyReclamations));
        }

        complaint.IsApproved = approved;
        complaint.Status = approved
            ? ReclamationStatus.Cloturee
            : ReclamationStatus.EnCoursDeTraitement;
        complaint.UpdatedAt = DateTime.UtcNow;

        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = approved
            ? $"La solution de la réclamation {complaint.Code} a été approuvée."
            : $"La solution de la réclamation {complaint.Code} a été rejetée.";

        return RedirectToAction(nameof(Details), new { id });
    }

    private static string GetStatusLabel(ReclamationStatus status) => status switch
    {
        ReclamationStatus.PasEncoreTraitee => "Pas encore traitée",
        ReclamationStatus.EnCoursDeTraitement => "En cours de traitement",
        ReclamationStatus.Resolue => "Résolue",
        ReclamationStatus.PasDeSolution => "Pas de solution",
        ReclamationStatus.Approuvee => "Approuvée",
        ReclamationStatus.Desapprouvee => "Désapprouvée",
        ReclamationStatus.Cloturee => "Clôturée",
        _ => status.ToString()
    };

    private async Task<Reclamation?> GetOwnedComplaintAsync(int id)
    {
        var userId = _userManager.GetUserId(User);
        return await _context.Reclamations
            .FirstOrDefaultAsync(r => r.Id == id && r.UserId == userId);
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
