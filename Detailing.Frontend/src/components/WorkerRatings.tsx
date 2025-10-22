import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react';
import { apiService } from '../services/api';
import { format } from 'date-fns';
import { ru } from 'date-fns/locale';

interface WorkerRatingsProps {
  workerId: number;
}

export default function WorkerRatings({ workerId }: WorkerRatingsProps) {
  const { data: ratings = [], isLoading } = useQuery({
    queryKey: ['workerRatings', workerId],
    queryFn: () => apiService.getWorkerRatings(workerId),
  });

  const { data: averageData } = useQuery({
    queryKey: ['workerAverageRating', workerId],
    queryFn: () => apiService.getWorkerAverageRating(workerId),
  });

  if (isLoading) {
    return (
      <div className="text-center py-4">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary-600 border-r-transparent"></div>
      </div>
    );
  }

  const averageRating = averageData?.averageRating || 0;

  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100 mb-4">Оценки работника</h3>
      
      {/* Average Rating */}
      <div className="mb-6 p-4 bg-gradient-to-r from-yellow-50 to-orange-50 dark:from-yellow-900/20 dark:to-orange-900/20 rounded-lg border border-yellow-200 dark:border-yellow-800">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Star className="h-8 w-8 text-yellow-500 fill-yellow-500" />
            <div>
              <div className="text-3xl font-bold text-gray-900 dark:text-gray-100">
                {averageRating.toFixed(1)}
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-400">
                Средняя оценка
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="text-2xl font-semibold text-gray-900 dark:text-gray-100">
              {ratings.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">
              {ratings.length === 1 ? 'оценка' : ratings.length < 5 ? 'оценки' : 'оценок'}
            </div>
          </div>
        </div>
      </div>

      {/* Ratings List */}
      {ratings.length === 0 ? (
        <div className="text-center py-8 text-gray-500 dark:text-gray-400">
          Пока нет оценок
        </div>
      ) : (
        <div className="space-y-3">
          {ratings.map((rating) => (
            <div
              key={rating.id}
              className="p-4 border border-gray-200 dark:border-gray-700 rounded-lg hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                    Заказ #{rating.orderId}
                  </span>
                </div>
                <div className="flex items-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`h-4 w-4 ${
                        star <= rating.rating
                          ? 'text-yellow-400 fill-yellow-400'
                          : 'text-gray-300 dark:text-gray-600'
                      }`}
                    />
                  ))}
                </div>
              </div>
              
              {rating.comment && (
                <p className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                  "{rating.comment}"
                </p>
              )}
              
              <div className="text-xs text-gray-500 dark:text-gray-500">
                {format(new Date(rating.createdAt), 'dd MMMM yyyy, HH:mm', { locale: ru })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
