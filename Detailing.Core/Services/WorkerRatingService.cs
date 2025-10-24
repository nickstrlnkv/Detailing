using Detailing.Core.Data;
using Detailing.Core.DTOs.WorkerRating;
using Detailing.Core.Entities;
using Microsoft.EntityFrameworkCore;

namespace Detailing.Core.Services;

public class WorkerRatingService
{
    private readonly DetailingDatabaseContext _context;

    public WorkerRatingService(DetailingDatabaseContext context)
    {
        _context = context;
    }

    public async Task<List<WorkerRatingDto>> GetRatingsByWorkerIdAsync(int workerId)
    {
        return await _context.WorkerRatings
            .Where(r => r.WorkerId == workerId)
            .Include(r => r.Worker)
            .Select(r => new WorkerRatingDto
            {
                Id = r.Id,
                OrderId = r.OrderId,
                WorkerId = r.WorkerId,
                WorkerUsername = r.Worker.Username,
                Rating = r.Rating,
                Comment = r.Comment,
                CreatedAt = r.CreatedAt ?? DateTime.MinValue
            })
            .OrderByDescending(r => r.CreatedAt)
            .ToListAsync();
    }

    public async Task<List<WorkerRatingDto>> GetRatingsByOrderIdAsync(int orderId)
    {
        return await _context.WorkerRatings
            .Where(r => r.OrderId == orderId)
            .Include(r => r.Worker)
            .Select(r => new WorkerRatingDto
            {
                Id = r.Id,
                OrderId = r.OrderId,
                WorkerId = r.WorkerId,
                WorkerUsername = r.Worker.Username,
                Rating = r.Rating,
                Comment = r.Comment,
                CreatedAt = r.CreatedAt ?? DateTime.MinValue
            })
            .ToListAsync();
    }

    public async Task<WorkerRatingDto> CreateRatingAsync(CreateWorkerRatingDto dto)
    {
        // Check if rating already exists
        var existing = await _context.WorkerRatings
            .FirstOrDefaultAsync(r => r.OrderId == dto.OrderId && r.WorkerId == dto.WorkerId);

        if (existing != null)
        {
            throw new InvalidOperationException("Оценка для этого работника по данному заказу уже существует");
        }

        var rating = new WorkerRating
        {
            OrderId = dto.OrderId,
            WorkerId = dto.WorkerId,
            Rating = dto.Rating,
            Comment = dto.Comment,
            CreatedAt = DateTime.SpecifyKind(DateTime.UtcNow, DateTimeKind.Unspecified)
        };

        _context.WorkerRatings.Add(rating);
        await _context.SaveChangesAsync();

        var worker = await _context.Users.FindAsync(dto.WorkerId);

        return new WorkerRatingDto
        {
            Id = rating.Id,
            OrderId = rating.OrderId,
            WorkerId = rating.WorkerId,
            WorkerUsername = worker?.Username ?? "",
            Rating = rating.Rating,
            Comment = rating.Comment,
            CreatedAt = rating.CreatedAt ?? DateTime.MinValue
        };
    }

    public async Task<double> GetAverageRatingAsync(int workerId)
    {
        var ratings = await _context.WorkerRatings
            .Where(r => r.WorkerId == workerId)
            .ToListAsync();

        if (!ratings.Any())
            return 0;

        return ratings.Average(r => r.Rating);
    }

    public async Task<WorkerRatingDto> UpdateRatingAsync(int ratingId, UpdateWorkerRatingDto dto)
    {
        var rating = await _context.WorkerRatings
            .Include(r => r.Worker)
            .FirstOrDefaultAsync(r => r.Id == ratingId);

        if (rating == null)
        {
            throw new InvalidOperationException("Оценка не найдена");
        }

        rating.Rating = dto.Rating;
        rating.Comment = dto.Comment;

        await _context.SaveChangesAsync();

        return new WorkerRatingDto
        {
            Id = rating.Id,
            OrderId = rating.OrderId,
            WorkerId = rating.WorkerId,
            WorkerUsername = rating.Worker.Username,
            Rating = rating.Rating,
            Comment = rating.Comment,
            CreatedAt = rating.CreatedAt ?? DateTime.MinValue
        };
    }
}
