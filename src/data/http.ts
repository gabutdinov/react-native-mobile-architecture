type QueryValue = string | number | boolean | undefined;

export type JsonClient = {
  get(
    path: string,
    query?: Readonly<Record<string, QueryValue>>,
    signal?: AbortSignal,
  ): Promise<unknown>;
};

type FetchResponse = {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
};

type FetchLike = (
  url: string,
  init: { method: 'GET'; signal?: AbortSignal },
) => Promise<FetchResponse>;

export class HttpError extends Error {
  constructor(readonly status: number, message: string) {
    super(message);
    this.name = 'HttpError';
  }
}

export function createFetchJsonClient(
  baseUrl: string,
  fetcher: FetchLike = (url, init) => fetch(url, init),
): JsonClient {
  const normalizedBaseUrl = baseUrl.replace(/\/$/, '');

  return {
    async get(path, query = {}, signal) {
      const queryString = Object.entries(query)
        .filter((entry): entry is [string, Exclude<QueryValue, undefined>] =>
          Boolean(entry[1] !== undefined),
        )
        .sort(([left], [right]) => left.localeCompare(right))
        .map(
          ([key, value]) =>
            `${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`,
        )
        .join('&');

      const url = `${normalizedBaseUrl}${path}${
        queryString.length > 0 ? `?${queryString}` : ''
      }`;
      const response = await fetcher(url, { method: 'GET', signal });

      if (!response.ok) {
        throw new HttpError(
          response.status,
          `GET ${path} returned ${response.status}`,
        );
      }

      try {
        return await response.json();
      } catch {
        throw new Error(`GET ${path} returned malformed JSON`);
      }
    },
  };
}
