import { QueryClient } from '@tanstack/react-query';
import { HttpError } from '../data/http';

const fiveMinutes = 5 * 60 * 1000;
const thirtyMinutes = 30 * 60 * 1000;

export function createAppQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: fiveMinutes,
        gcTime: thirtyMinutes,
        refetchOnWindowFocus: true,
        retry(failureCount, error) {
          if (error instanceof HttpError && error.status < 500) {
            return false;
          }

          return failureCount < 2;
        },
      },
    },
  });
}
