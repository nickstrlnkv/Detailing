using Detailing.Core.DTOs.Training;

namespace Detailing.Core.Interfaces;

public interface ITrainingService
{
    Task<List<TrainingIncomeDto>> GetAllAsync(DateTime? from = null, DateTime? to = null);
    Task<TrainingIncomeDto> CreateAsync(CreateTrainingIncomeDto dto);
    Task<bool> DeleteAsync(int id);
}
