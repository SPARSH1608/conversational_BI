import { create, getById, getByToken, buildShareUrl } from '../src/services/dashboard.service';

describe('dashboard.service', () => {
  it('create returns dashboard with id, shareToken, and widgets', () => {
    const d = create('Test', [{ queryId: 'q_1', chartType: 'bar', position: { x: 0, y: 0 } }]);
    expect(d.id).toMatch(/^d_/);
    expect(d.shareToken).toMatch(/^tok_/);
    expect(d.widgets).toHaveLength(1);
  });

  it('getById returns undefined for unknown id', () => {
    expect(getById('d_notexist')).toBeUndefined();
  });

  it('getByToken returns the dashboard for a valid share token', () => {
    const d = create('Shared', []);
    const found = getByToken(d.shareToken);
    expect(found).toBeDefined();
    expect(found!.id).toBe(d.id);
  });

  it('getByToken returns undefined for unknown token', () => {
    expect(getByToken('tok_notexist')).toBeUndefined();
  });

  it('buildShareUrl constructs the correct URL', () => {
    const url = buildShareUrl('tok_abc123', 'https://app.example.com');
    expect(url).toBe('https://app.example.com/share/tok_abc123');
  });
});
