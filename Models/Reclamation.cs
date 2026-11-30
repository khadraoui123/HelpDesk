using System.ComponentModel.DataAnnotations;
using HelpDesk.Models.Enums;

namespace HelpDesk.Models;

public class Reclamation
{
    public int Id { get; set; }

    [Required]
    [StringLength(50)]
    public string Code { get; set; } = string.Empty;

    [Required]
    [StringLength(200)]
    public string Titre { get; set; } = string.Empty;

    [Required]
    public string Description { get; set; } = string.Empty;

    [StringLength(8000)]
    public string? Logs { get; set; }

    [StringLength(300)]
    public string? ScreenshotPath { get; set; }

    [Required]
    [StringLength(100)]
    public string Type { get; set; } = string.Empty;

    public ReclamationStatus Status { get; set; } = ReclamationStatus.PasEncoreTraitee;

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;

    public DateTime? UpdatedAt { get; set; }

    public string UserId { get; set; } = string.Empty;
    public ApplicationUser User { get; set; } = null!;

    public string? TechnicianId { get; set; }
    public ApplicationUser? Technician { get; set; }

    public bool? IsApproved { get; set; }

    [Range(1, 5)]
    public int? Rating { get; set; }

    [StringLength(1000)]
    public string? RatingComment { get; set; }

    public ICollection<CorrectiveAction> CorrectiveActions { get; set; } = new List<CorrectiveAction>();
}
