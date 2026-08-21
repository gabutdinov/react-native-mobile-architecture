import { createFetchJsonClient, HttpError } from '../http';

describe('createFetchJsonClient', () => {
  test('builds a stable query string and forwards cancellation', async () => {
    const controller = new AbortController();
    const fetcher = jest.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ result: 'ok' }),
    }));
    const client = createFetchJsonClient('https://example.test/', fetcher);

    await expect(
      client.get(
        '/trips',
        { search: 'Berlin & Potsdam', cursor: undefined, page: 2 },
        controller.signal,
      ),
    ).resolves.toEqual({ result: 'ok' });

    expect(fetcher).toHaveBeenCalledWith(
      'https://example.test/trips?page=2&search=Berlin%20%26%20Potsdam',
      { method: 'GET', signal: controller.signal },
    );
  });

  test('rejects unsuccessful and malformed responses', async () => {
    const failingClient = createFetchJsonClient(
      'https://example.test',
      async () => ({
        ok: false,
        status: 503,
        json: async () => ({}),
      }),
    );
    const malformedClient = createFetchJsonClient(
      'https://example.test',
      async () => ({
        ok: true,
        status: 200,
        json: async () => {
          throw new SyntaxError('Unexpected token');
        },
      }),
    );

    await expect(failingClient.get('/trips')).rejects.toEqual(
      new HttpError(503, 'GET /trips returned 503'),
    );
    await expect(malformedClient.get('/trips')).rejects.toThrow(
      'GET /trips returned malformed JSON',
    );
  });
});
