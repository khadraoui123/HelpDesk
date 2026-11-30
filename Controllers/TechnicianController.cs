using HelpDesk.Data;
using HelpDesk.Models;
using HelpDesk.Models.Enums;
using HelpDesk.Services;
using HelpDesk.ViewModels;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Controllers;

[Authorize(Roles = "Technicien")]
public class TechnicianController : Controller
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly INotificationService _notificationService;

    private static readonly string[] MonthLabels =
    {
        "Jan", "Fév", "Mar", "Avr", "Mai", "Juin",
        "Juil", "Août", "Sep", "Oct", "Nov", "Déc"
    };

    public TechnicianController(
        AppDbContext context,
        UserManager<ApplicationUser> userManager,
        INotificationService notificationService)
    {
        _context = context;
        _userManager = userManager;
        _notificationService = notificationService;
    }

    // GET: /Technician/Dashboard
    [HttpGet]
    public async Task<IActionResult> Dashboard()
    {
        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return Challenge();
        }

        var technician = await _userManager.FindByIdAsync(technicianId);
        if (technician is null)
        {
            return Challenge();
        }

        var assigned = _context.Reclamations
            .AsNoTracking()
            .Where(r => r.TechnicianId == technicianId);

        // EF Core groups by month/year directly in SQL. UpdatedAt is set when a
        // technician moves a complaint to Resolue, so it is the right date to chart.
        var monthlyResolvedCounts = await _context.Reclamations
            .AsNoTracking()
            .Where(r => r.TechnicianId == technicianId
                     && r.Status == ReclamationStatus.Resolue
                     && r.UpdatedAt != null)
            .GroupBy(r => new
            {
                Year = r.UpdatedAt!.Value.Year,
                Month = r.UpdatedAt!.Value.Month
            })
            .Select(g => new
            {
                g.Key.Year,
                g.Key.Month,
                Count = g.Count()
            })
            .OrderBy(row => row.Year)
            .ThenBy(row => row.Month)
            .ToListAsync();

        var recentFeedback = await assigned
            .Where(r => r.Rating != null)
            .OrderByDescending(r => r.UpdatedAt)
            .Take(5)
            .Select(r => new TechnicianFeedbackViewModel
            {
                ReclamationId = r.Id,
                ReclamationCode = r.Code,
                UserName = r.User.FullName ?? r.User.UserName ?? "Utilisateur",
                Rating = r.Rating!.Value,
                Comment = r.RatingComment,
                RatedAt = r.UpdatedAt
            })
            .ToListAsync();

        var model = new TechnicianDashboardViewModel
        {
            TotalAssigned = await assigned.CountAsync(),
            EnCours = await assigned.CountAsync(r => r.Status == ReclamationStatus.EnCoursDeTraitement),
            Resolue = await assigned.CountAsync(r => r.Status == ReclamationStatus.Resolue),
            PasDeSolution = await assigned.CountAsync(r => r.Status == ReclamationStatus.PasDeSolution),
            AverageRating = technician.AverageRating,
            RatedCount = await assigned.CountAsync(r => r.Rating != null),
            RecentFeedback = recentFeedback,
            Available = await _context.Reclamations
                .AsNoTracking()
                .CountAsync(r => r.TechnicianId == null
                                 && r.Status == ReclamationStatus.PasEncoreTraitee),
            MonthlyResolvedChartData = monthlyResolvedCounts
                .Select(row => new ChartDataPoint
                {
                    Label = $"{MonthLabels[row.Month - 1]} {row.Year}",
                    Value = row.Count
                })
                .ToList(),
            RecentComplaints = await assigned
                .Include(r => r.User)
                .OrderByDescending(r => r.CreatedAt)
                .Take(5)
                .ToListAsync()
        };

        return View(model);
    }

    // GET: /Technician/MyReclamations?status=Resolue
    [HttpGet]
    public async Task<IActionResult> MyReclamations(ReclamationStatus? status)
    {
        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return Challenge();
        }

        var query = _context.Reclamations
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.TechnicianId == technicianId);

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        var complaints = await query
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();

        ViewBag.StatusFilter = status?.ToString();
        ViewBag.Statuses = new SelectList(
            Enum.GetValues<ReclamationStatus>()
                .Select(s => new SelectListItem
                {
                    Value = s.ToString(),
                    Text = GetStatusLabel(s)
                }),
            nameof(SelectListItem.Value),
            nameof(SelectListItem.Text),
            status?.ToString());

        return View(complaints);
    }

    // GET: /Technician/AvailableReclamations
    [HttpGet]
    public async Task<IActionResult> AvailableReclamations()
    {
        var complaints = await _context.Reclamations
            .AsNoTracking()
            .Include(r => r.User)
            .Where(r => r.TechnicianId == null
                        && r.Status == ReclamationStatus.PasEncoreTraitee)
            .OrderBy(r => r.CreatedAt)
            .ToListAsync();

        return View(complaints);
    }

    // POST: /Technician/Claim/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> Claim(int id)
    {
        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return Challenge();
        }

        var complaint = await _context.Reclamations
            .FirstOrDefaultAsync(r => r.Id == id && r.TechnicianId == null);

        if (complaint is null)
        {
            TempData["ErrorMessage"] = "Cette réclamation n'est plus disponible.";
            return RedirectToAction(nameof(AvailableReclamations));
        }

        if (complaint.Status != ReclamationStatus.PasEncoreTraitee)
        {
            TempData["ErrorMessage"] =
                "Seules les réclamations pas encore traitées peuvent être prises en charge.";
            return RedirectToAction(nameof(AvailableReclamations));
        }

        complaint.TechnicianId = technicianId;
        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = $"Vous avez pris en charge la réclamation {complaint.Code}.";
        return RedirectToAction(nameof(Details), new { id });
    }

    // GET: /Technician/Details/5
    [HttpGet]
    public async Task<IActionResult> Details(int id)
    {
        return await BuildDetailsViewAsync(id, new AddActionViewModel { ReclamationId = id });
    }

    // POST: /Technician/AddAction
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AddAction([Bind(Prefix = "AddAction")] AddActionViewModel model)
    {
        var complaint = await GetAssignedComplaintAsync(model.ReclamationId);
        if (complaint is null)
        {
            return NotFound();
        }

        if (!ModelState.IsValid)
        {
            return await BuildDetailsViewAsync(complaint.Id, model);
        }

        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return Challenge();
        }

        var action = new CorrectiveAction
        {
            Description = model.Description.Trim(),
            ActionType = model.ActionType.Trim(),
            ReclamationId = complaint.Id,
            TechnicianId = technicianId,
            CreatedAt = DateTime.UtcNow
        };

        _context.CorrectiveActions.Add(action);

        if (complaint.Status == ReclamationStatus.PasEncoreTraitee)
        {
            complaint.Status = ReclamationStatus.EnCoursDeTraitement;
        }

        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        TempData["SuccessMessage"] = "L'action corrective a été enregistrée.";
        return RedirectToAction(nameof(Details), new { id = complaint.Id });
    }

    // POST: /Technician/UpdateStatus/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> UpdateStatus(int id, ReclamationStatus status)
    {
        var complaint = await GetAssignedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        var allowedStatuses = new[]
        {
            ReclamationStatus.EnCoursDeTraitement,
            ReclamationStatus.Resolue,
            ReclamationStatus.PasDeSolution
        };

        if (!allowedStatuses.Contains(status))
        {
            TempData["ErrorMessage"] = "Ce statut ne peut pas être défini par un technicien.";
            return RedirectToAction(nameof(Details), new { id });
        }

        complaint.Status = status;
        complaint.IsApproved = null;
        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (status == ReclamationStatus.Resolue)
        {
            var link = Url.Action("Details", "User", new { id = complaint.Id })
                       ?? $"/User/Details/{complaint.Id}";

            await _notificationService.SendNotificationAsync(
                complaint.UserId,
                $"Votre réclamation {complaint.Code} a été résolue.",
                link);
        }

        TempData["SuccessMessage"] = $"Le statut de la réclamation {complaint.Code} a été mis à jour.";
        return RedirectToAction(nameof(Details), new { id });
    }

    // POST: /Technician/CloseComplaint/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> CloseComplaint(int id)
    {
        var complaint = await GetAssignedComplaintAsync(id);
        if (complaint is null)
        {
            return NotFound();
        }

        if (complaint.IsApproved != true)
        {
            TempData["ErrorMessage"] =
                "La clôture n'est possible que si l'utilisateur a approuvé la solution.";
            return RedirectToAction(nameof(Details), new { id });
        }

        complaint.Status = ReclamationStatus.Cloturee;
        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        var link = Url.Action("Details", "User", new { id = complaint.Id })
                   ?? $"/User/Details/{complaint.Id}";

        await _notificationService.SendNotificationAsync(
            complaint.UserId,
            $"Votre réclamation {complaint.Code} a été clôturée.",
            link);

        TempData["SuccessMessage"] = $"La réclamation {complaint.Code} a été clôturée.";
        return RedirectToAction(nameof(Details), new { id });
    }

    private async Task<Reclamation?> GetAssignedComplaintAsync(int id)
    {
        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return null;
        }

        return await _context.Reclamations
            .FirstOrDefaultAsync(r => r.Id == id && r.TechnicianId == technicianId);
    }

    private async Task<IActionResult> BuildDetailsViewAsync(int id, AddActionViewModel addAction)
    {
        var technicianId = _userManager.GetUserId(User);
        if (technicianId is null)
        {
            return Challenge();
        }

        var complaint = await _context.Reclamations
            .AsNoTracking()
            .Include(r => r.User)
            .Include(r => r.CorrectiveActions)
                .ThenInclude(c => c.Technician)
            .FirstOrDefaultAsync(r => r.Id == id && r.TechnicianId == technicianId);

        if (complaint is null)
        {
            return NotFound();
        }

        return View("Details", new TechnicianDetailsViewModel
        {
            Complaint = complaint,
            AddAction = addAction
        });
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
}
