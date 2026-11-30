using HelpDesk.Models;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;

namespace HelpDesk.Data;

public class AppDbContext : IdentityDbContext<ApplicationUser>
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<Reclamation> Reclamations => Set<Reclamation>();
    public DbSet<CorrectiveAction> CorrectiveActions => Set<CorrectiveAction>();
    public DbSet<Notification> Notifications => Set<Notification>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<ApplicationUser>(entity =>
        {
            entity.Property(u => u.AverageRating).HasDefaultValue(0d);
        });

        modelBuilder.Entity<Reclamation>(entity =>
        {
            entity.HasKey(r => r.Id);
            entity.HasIndex(r => r.Code).IsUnique();
            entity.Property(r => r.Code).IsRequired().HasMaxLength(50);
            entity.Property(r => r.Logs).HasMaxLength(8000);
            entity.Property(r => r.ScreenshotPath).HasMaxLength(300);
            entity.Property(r => r.RatingComment).HasMaxLength(1000);

            entity.HasOne(r => r.User)
                  .WithMany(u => u.CreatedReclamations)
                  .HasForeignKey(r => r.UserId)
                  .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(r => r.Technician)
                  .WithMany(u => u.AssignedReclamations)
                  .HasForeignKey(r => r.TechnicianId)
                  .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<CorrectiveAction>(entity =>
        {
            entity.HasKey(c => c.Id);

            entity.HasOne(c => c.Reclamation)
                  .WithMany(r => r.CorrectiveActions)
                  .HasForeignKey(c => c.ReclamationId)
                  .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(c => c.Technician)
                  .WithMany()
                  .HasForeignKey(c => c.TechnicianId)
                  .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<Notification>(entity =>
        {
            entity.HasKey(n => n.Id);
            entity.Property(n => n.UserId).IsRequired().HasMaxLength(450);
            entity.Property(n => n.Message).IsRequired().HasMaxLength(1000);
            entity.Property(n => n.Link).HasMaxLength(500);
            entity.HasIndex(n => new { n.UserId, n.CreatedAt });
        });
    }
}
