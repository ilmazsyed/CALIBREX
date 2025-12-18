/**
 * Executes a function with exponential backoff and server-aware retry logic.
 * Specifically handles 429 RESOURCE_EXHAUSTED and 503 SERVICE_UNAVAILABLE.
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  maxRetries: number = 3,
  initialDelay: number = 2000
): Promise<T> {
  let lastError: any;
  
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;
      
      const errorMessage = typeof error === 'string' ? error : (error?.message || '');
      const isRateLimit = 
        errorMessage.includes('429') || 
        errorMessage.includes('RESOURCE_EXHAUSTED') ||
        error?.status === 'RESOURCE_EXHAUSTED' ||
        error?.code === 429;

      const isServiceUnavailable = 
        errorMessage.includes('503') || 
        error?.status === 'UNAVAILABLE' ||
        error?.code === 503;

      if ((isRateLimit || isServiceUnavailable) && attempt < maxRetries) {
        let delay = initialDelay * Math.pow(2, attempt);
        
        // Extract server-provided retry delay if available (e.g., "24s")
        const details = error?.details || [];
        const retryInfo = Array.isArray(details) 
          ? details.find((d: any) => d['@type'] === 'type.googleapis.com/google.rpc.RetryInfo')
          : null;
        
        if (retryInfo?.retryDelay) {
          const match = retryInfo.retryDelay.match(/(\d+)/);
          if (match) {
            // Convert seconds to ms and add a safety buffer
            const serverDelay = parseInt(match[1], 10) * 1000;
            delay = Math.max(delay, serverDelay + 500);
          }
        }

        console.warn(`[Calibrex] Uplink Congested (Attempt ${attempt + 1}/${maxRetries}). Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }
      
      throw error;
    }
  }
  
  throw lastError;
}
