// Cloudflare Workers runtime environment bindings (matches wrangler.jsonc)
interface R2PutOptions {
  httpMetadata?: {
    contentType?: string;
    contentDisposition?: string;
    cacheControl?: string;
  };
  customMetadata?: Record<string, string>;
}

interface R2ObjectBody {
  body: ReadableStream;
  arrayBuffer(): Promise<ArrayBuffer>;
  text(): Promise<string>;
  json<T = unknown>(): Promise<T>;
  size: number;
  etag?: string;
  httpMetadata?: {
    contentType?: string;
    contentDisposition?: string;
    cacheControl?: string;
  };
}

interface R2ListResult {
  objects: Array<{ key: string; size: number }>;
  truncated: boolean;
  cursor?: string;
}

interface R2BucketBinding {
  get(key: string): Promise<R2ObjectBody | null>;
  head(key: string): Promise<{ size: number; etag?: string } | null>;
  put(
    key: string,
    value: ReadableStream | ArrayBuffer | ArrayBufferView | string,
    options?: R2PutOptions
  ): Promise<unknown>;
  delete(keys: string | string[]): Promise<void>;
  list(options?: { prefix?: string; cursor?: string; limit?: number }): Promise<R2ListResult>;
}

interface CloudflareEnv {
  PAPERS_BUCKET?: R2BucketBinding;
  STORAGE_MODE?: string;
  R2_PUBLIC_BASE_URL?: string;
  AUTO_CACHE_TO_R2?: string;
  LOCAL_CACHE_DIR?: string;
  /** Free-tier hard cutoff guardrails */
  R2_MAX_STORAGE_MB?: string;
  R2_MAX_SINGLE_FILE_MB?: string;
  R2_MAX_MONTHLY_WRITES?: string;
  R2_MAX_MONTHLY_READS?: string;
  R2_EMERGENCY_STOP?: string;
  /** Admin passcode required to upload/delete custom papers into R2 */
  UPLOAD_ADMIN_TOKEN?: string;
}
