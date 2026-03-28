import { generateSQL } from '../src/services/llm.service';
import { Schema, Message } from '../src/types';

const mockCreate = jest.fn();

jest.mock('openai', () => {
  return {
    __esModule: true,
    default: jest.fn().mockImplementation(() => ({
      chat: { completions: { create: mockCreate } },
    })),
  };
});

const mockSchema: Schema = {
  tables: [
    {
      name: 'orders',
      columns: [
        { name: 'id', type: 'integer', isFK: false },
        { name: 'total', type: 'numeric', isFK: false },
      ],
      rowCount: 10000,
      sampleRows: [{ id: 1, total: 99.99 }],
    },
  ],
  relationships: [],
  summary: '1 table, 2 columns, 10,000 orders',
};

beforeEach(() => jest.clearAllMocks());

describe('generateSQL', () => {
  it('returns SQL string from OpenAI response', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id, total FROM orders LIMIT 5' } }],
    });
    const result = await generateSQL('top 5 orders', mockSchema, [], 'sk-test');
    expect(result.sql).toBe('SELECT id, total FROM orders LIMIT 5');
    expect(result.error).toBeUndefined();
  });

  it('returns error when attempt >= 3', async () => {
    const result = await generateSQL('top 5 orders', mockSchema, [], 'sk-test', undefined, 3);
    expect(result.error).toMatch(/Could not generate valid SQL after 3 attempts/);
    expect(mockCreate).not.toHaveBeenCalled();
  });

  it('includes previousError in the user message when provided', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT id FROM orders' } }],
    });
    await generateSQL('top 5 orders', mockSchema, [], 'sk-test', 'syntax error at position 7');
    const callArgs = mockCreate.mock.calls[0][0];
    const userMsg = callArgs.messages.find(
      (m: { role: string; content: string }) => m.role === 'user'
    );
    expect(userMsg.content).toContain('syntax error at position 7');
  });

  it('includes last 5 history messages in the prompt', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: 'SELECT 1' } }],
    });
    const history: Message[] = [
      { role: 'user', content: 'first question' },
      { role: 'assistant', content: 'SELECT * FROM orders' },
    ];
    await generateSQL('follow up', mockSchema, history, 'sk-test');
    const callArgs = mockCreate.mock.calls[0][0];
    const msgs = callArgs.messages as Array<{ role: string; content: string }>;
    expect(msgs.some((m) => m.content === 'first question')).toBe(true);
    expect(msgs.some((m) => m.content === 'SELECT * FROM orders')).toBe(true);
  });

  it('re-throws on 401 invalid API key error', async () => {
    const authError = Object.assign(new Error('Incorrect API key provided'), { status: 401 });
    mockCreate.mockRejectedValueOnce(authError);
    await expect(generateSQL('question', mockSchema, [], 'sk-invalid')).rejects.toThrow(
      'Incorrect API key provided'
    );
  });
});
  it('returns empty string sql when OpenAI returns null content', async () => {
    mockCreate.mockResolvedValueOnce({
      choices: [{ message: { content: null } }],
    });
    const result = await generateSQL('top orders', mockSchema, [], 'sk-test');
    expect(result.sql).toBe('');
  });
