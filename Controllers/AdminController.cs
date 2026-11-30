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

[Authorize(Roles = "Admin")]
public class AdminController : Controller
{
    private readonly AppDbContext _context;
    private readonly UserManager<ApplicationUser> _userManager;
    private readonly RoleManager<IdentityRole> _roleManager;
    private readonly SignInManager<ApplicationUser> _signInManager;
    private readonly INotificationService _notificationService;
    private readonly IExportService _exportService;

    public AdminController(
        AppDbContext context,
        UserManager<ApplicationUser> userManager,
        RoleManager<IdentityRole> roleManager,
        SignInManager<ApplicationUser> signInManager,
        INotificationService notificationService,
        IExportService exportService)
    {
        _context = context;
        _userManager = userManager;
        _roleManager = roleManager;
        _signInManager = signInManager;
        _notificationService = notificationService;
        _exportService = exportService;
    }

    // GET: /Admin/Dashboard
    [HttpGet]
    public async Task<IActionResult> Dashboard()
    {
        var technicianRoleId = await _context.Roles
            .Where(r => r.Name == "Technicien")
            .Select(r => r.Id)
            .FirstOrDefaultAsync();

        var complaintTypeCounts = await _context.Reclamations
            .AsNoTracking()
            .GroupBy(r => r.Type)
            .Select(g => new
            {
                Type = g.Key,
                Count = g.Count()
            })
            .OrderByDescending(row => row.Count)
            .ToListAsync();

        var model = new AdminDashboardViewModel
        {
            TotalUsers = await _userManager.Users.CountAsync(),
            TotalTechnicians = technicianRoleId is null
                ? 0
                : await _context.UserRoles.CountAsync(ur => ur.RoleId == technicianRoleId),
            TotalComplaints = await _context.Reclamations.CountAsync(),
            OpenComplaints = await _context.Reclamations
                .CountAsync(r => r.Status != ReclamationStatus.Cloturee),
            TypeChartData = complaintTypeCounts
                .Select(row => new ChartDataPoint
                {
                    Label = string.IsNullOrWhiteSpace(row.Type) ? "Non défini" : row.Type,
                    Value = row.Count
                })
                .ToList(),
            RecentUsers = await _userManager.Users
                .AsNoTracking()
                .OrderBy(u => u.FullName)
                .Take(5)
                .ToListAsync(),
            RecentComplaints = await _context.Reclamations
                .AsNoTracking()
                .Include(r => r.User)
                .Include(r => r.Technician)
                .OrderByDescending(r => r.CreatedAt)
                .Take(5)
                .ToListAsync()
        };

        return View(model);
    }

    // GET: /Admin/Users
    [HttpGet]
    public async Task<IActionResult> Users()
    {
        var rows = await (from user in _userManager.Users.AsNoTracking()
                          join userRole in _context.UserRoles on user.Id equals userRole.UserId into userRoles
                          from userRole in userRoles.DefaultIfEmpty()
                          join role in _context.Roles on userRole.RoleId equals role.Id into roles
                          from role in roles.DefaultIfEmpty()
                          select new
                          {
                              User = user,
                              Role = role.Name ?? "—"
                          }).ToListAsync();

        var users = rows
            .GroupBy(row => row.User.Id)
            .Select(group => new AdminUserViewModel
            {
                User = group.First().User,
                Role = string.Join(", ", group.Select(row => row.Role).Distinct())
            })
            .OrderBy(item => item.User.FullName)
            .ToList();

        ViewBag.CurrentUserId = _userManager.GetUserId(User);
        return View(users);
    }

    // GET: /Admin/EditUser/5
    [HttpGet]
    public async Task<IActionResult> EditUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        var roles = await _userManager.GetRolesAsync(user);
        var model = new AdminEditUserViewModel
        {
            Id = user.Id,
            FullName = user.FullName,
            Email = user.Email ?? string.Empty,
            Role = roles.FirstOrDefault() ?? "Utilisateur",
            AvailableRoles = await GetRoleNamesAsync()
        };

        return View(model);
    }

    // POST: /Admin/EditUser/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> EditUser(AdminEditUserViewModel model)
    {
        model.AvailableRoles = await GetRoleNamesAsync();

        if (!ModelState.IsValid)
        {
            return View(model);
        }

        if (!model.AvailableRoles.Contains(model.Role))
        {
            ModelState.AddModelError(nameof(model.Role), "Le rôle sélectionné est invalide.");
            return View(model);
        }

        var user = await _userManager.FindByIdAsync(model.Id);
        if (user is null)
        {
            return NotFound();
        }

        var isCurrentUser = user.Id == _userManager.GetUserId(User);

        var newEmail = model.Email.Trim();
        user.FullName = model.FullName.Trim();
        user.Email = newEmail;
        user.UserName = newEmail;
        user.Role = model.Role;

        var updateResult = await _userManager.UpdateAsync(user);
        if (!updateResult.Succeeded)
        {
            AddIdentityErrors(updateResult);
            return View(model);
        }

        // Identity membership is stored in AspNetUserRoles, not on the ApplicationUser row.
        // Remove every old role explicitly, then add the new one through UserManager.
        var currentRoles = await _userManager.GetRolesAsync(user);
        foreach (var oldRole in currentRoles.Where(r => r != model.Role))
        {
            var removeResult = await _userManager.RemoveFromRoleAsync(user, oldRole);
            if (!removeResult.Succeeded)
            {
                AddIdentityErrors(removeResult);
                return View(model);
            }
        }

        if (!await _userManager.IsInRoleAsync(user, model.Role))
        {
            var addResult = await _userManager.AddToRoleAsync(user, model.Role);
            if (!addResult.Succeeded)
            {
                AddIdentityErrors(addResult);
                return View(model);
            }
        }

        // Role claims are baked into the auth cookie. Changing the security stamp makes
        // stale cookies invalid on the next request, so the new role really takes effect.
        var stampResult = await _userManager.UpdateSecurityStampAsync(user);
        if (!stampResult.Succeeded)
        {
            AddIdentityErrors(stampResult);
            return View(model);
        }

        if (isCurrentUser)
        {
            await _signInManager.RefreshSignInAsync(user);
        }

        var sessionNote = isCurrentUser
            ? " Votre session utilise maintenant votre nouveau rôle."
            : " L'utilisateur devra se reconnecter pour utiliser son nouveau rôle.";
        TempData["SuccessMessage"] = $"L'utilisateur {user.FullName} a été mis à jour.{sessionNote}";

        if (isCurrentUser && model.Role != "Admin")
        {
            return RedirectToRoleDashboard(model.Role);
        }

        return RedirectToAction(nameof(Users));
    }

    // POST: /Admin/DeleteUser/5
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> DeleteUser(string id)
    {
        var user = await _userManager.FindByIdAsync(id);
        if (user is null)
        {
            return NotFound();
        }

        if (user.Id == _userManager.GetUserId(User))
        {
            TempData["ErrorMessage"] = "Vous ne pouvez pas supprimer votre propre compte administrateur.";
            return RedirectToAction(nameof(Users));
        }

        var hasCreatedComplaints = await _context.Reclamations.AnyAsync(r => r.UserId == id);
        var hasCorrectiveActions = await _context.CorrectiveActions.AnyAsync(c => c.TechnicianId == id);
        if (hasCreatedComplaints || hasCorrectiveActions)
        {
            TempData["ErrorMessage"] =
                "Ce compte est lié à des réclamations ou à des actions correctives et ne peut pas être supprimé.";
            return RedirectToAction(nameof(Users));
        }

        var result = await _userManager.DeleteAsync(user);
        if (!result.Succeeded)
        {
            TempData["ErrorMessage"] = string.Join(" ", result.Errors.Select(e => e.Description));
            return RedirectToAction(nameof(Users));
        }

        TempData["SuccessMessage"] = $"L'utilisateur {user.FullName} a été supprimé.";
        return RedirectToAction(nameof(Users));
    }

    // GET: /Admin/Complaints
    [HttpGet]
    public async Task<IActionResult> Complaints()
    {
        var complaints = await GetComplaintsWithUsersAsync();

        ViewBag.Technicians = await GetTechniciansAsync();
        return View(complaints);
    }

    // GET: /Admin/ExportToExcel
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ExportToExcel()
    {
        var complaints = await GetComplaintsWithUsersAsync();
        var bytes = _exportService.ExportComplaintsToExcel(complaints);
        var fileName = $"reclamations_{DateTime.UtcNow:yyyyMMdd_HHmm}.xlsx";

        return File(
            bytes,
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
            fileName);
    }

    // GET: /Admin/ExportToPdf
    [HttpGet]
    [Authorize(Roles = "Admin")]
    public async Task<IActionResult> ExportToPdf()
    {
        var complaints = await GetComplaintsWithUsersAsync();
        var bytes = _exportService.ExportComplaintsToPdf(complaints);
        var fileName = $"reclamations_{DateTime.UtcNow:yyyyMMdd_HHmm}.pdf";

        return File(bytes, "application/pdf", fileName);
    }

    private async Task<List<Reclamation>> GetComplaintsWithUsersAsync()
    {
        return await _context.Reclamations
            .AsNoTracking()
            .Include(r => r.User)
            .Include(r => r.Technician)
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();
    }

    // POST: /Admin/AssignTechnician
    [HttpPost]
    [ValidateAntiForgeryToken]
    public async Task<IActionResult> AssignTechnician(int complaintId, string? technicianId)
    {
        var complaint = await _context.Reclamations.FirstOrDefaultAsync(r => r.Id == complaintId);
        if (complaint is null)
        {
            return NotFound();
        }

        ApplicationUser? assignedTechnician = null;

        if (!string.IsNullOrWhiteSpace(technicianId))
        {
            var technician = await _userManager.FindByIdAsync(technicianId);
            if (technician is null || !await _userManager.IsInRoleAsync(technician, "Technicien"))
            {
                TempData["ErrorMessage"] = "Le technicien sélectionné est invalide.";
                return RedirectToAction(nameof(Complaints));
            }

            complaint.TechnicianId = technician.Id;
            assignedTechnician = technician;
        }
        else
        {
            complaint.TechnicianId = null;
        }

        complaint.UpdatedAt = DateTime.UtcNow;
        await _context.SaveChangesAsync();

        if (assignedTechnician is not null)
        {
            var link = Url.Action("Details", "Technician", new { id = complaint.Id })
                       ?? $"/Technician/Details/{complaint.Id}";

            await _notificationService.SendNotificationAsync(
                assignedTechnician.Id,
                $"La réclamation {complaint.Code} vous a été assignée.",
                link);
        }

        TempData["SuccessMessage"] = "L'affectation du technicien a été mise à jour.";
        return RedirectToAction(nameof(Complaints));
    }

    private async Task<List<string>> GetRoleNamesAsync()
    {
        return await _context.Roles
            .Where(r => r.Name != null)
            .Select(r => r.Name!)
            .OrderBy(name => name)
            .ToListAsync();
    }

    private async Task<List<ApplicationUser>> GetTechniciansAsync()
    {
        var technicianRoleId = await _context.Roles
            .Where(r => r.Name == "Technicien")
            .Select(r => r.Id)
            .FirstOrDefaultAsync();

        if (technicianRoleId is null)
        {
            return new List<ApplicationUser>();
        }

        return await (from user in _userManager.Users.AsNoTracking()
                      join userRole in _context.UserRoles on user.Id equals userRole.UserId
                      where userRole.RoleId == technicianRoleId
                      orderby user.FullName
                      select user).ToListAsync();
    }

    private IActionResult RedirectToRoleDashboard(string role) => role switch
    {
        "Admin" => RedirectToAction("Dashboard", "Admin"),
        "Technicien" => RedirectToAction("Dashboard", "Technician"),
        "Utilisateur" => RedirectToAction("Dashboard", "User"),
        _ => RedirectToAction("Index", "Home")
    };

    private void AddIdentityErrors(IdentityResult result)
    {
        foreach (var error in result.Errors)
        {
            ModelState.AddModelError(string.Empty, error.Description);
        }
    }
}
