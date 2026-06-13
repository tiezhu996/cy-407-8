import { setActivePinia, createPinia } from 'pinia';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ExhibitionStatus } from '@/types/enums';
import type { Exhibition } from '@/types/exhibition';

vi.mock('@/api/storage', () => ({
  exhibitionRepository: {
    list: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  }
}));

vi.mock('@/stores/artifact', () => ({
  useArtifactStore: vi.fn().mockReturnValue({ artifacts: [] })
}));

import { useExhibitionStore } from '@/stores/exhibition';

function makeExhibition(overrides: Partial<Exhibition> = {}): Exhibition {
  return {
    id: 'exhibition-test',
    title: '测试展览',
    intro: '测试简介',
    curator: '测试策展人',
    artifactIds: [],
    themeColor: '#173f35',
    backgroundMusicUrl: '',
    status: ExhibitionStatus.Draft,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  };
}

describe('exhibition store', () => {
  beforeEach(() => {
    setActivePinia(createPinia());
  });

  describe('publishExhibition', () => {
    it('should set status to Published when publishing', async () => {
      const store = useExhibitionStore();
      const draft = makeExhibition({ id: 'exh-1', status: ExhibitionStatus.Draft });
      store.exhibitions = [draft];

      await store.publishExhibition('exh-1');

      expect(store.getById('exh-1')?.status).toBe(ExhibitionStatus.Published);
    });

    it('should not leave status as Draft after publishing', async () => {
      const store = useExhibitionStore();
      const draft = makeExhibition({ id: 'exh-2', status: ExhibitionStatus.Draft });
      store.exhibitions = [draft];

      await store.publishExhibition('exh-2');

      expect(store.getById('exh-2')?.status).not.toBe(ExhibitionStatus.Draft);
    });
  });

  describe('unpublishExhibition', () => {
    it('should set status to Draft when unpublishing', async () => {
      const store = useExhibitionStore();
      const published = makeExhibition({ id: 'exh-3', status: ExhibitionStatus.Published });
      store.exhibitions = [published];

      await store.unpublishExhibition('exh-3');

      expect(store.getById('exh-3')?.status).toBe(ExhibitionStatus.Draft);
    });
  });

  describe('published getter', () => {
    it('should return only published exhibitions', () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'exh-a', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'exh-b', status: ExhibitionStatus.Published }),
        makeExhibition({ id: 'exh-c', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'exh-d', status: ExhibitionStatus.Published })
      ];

      expect(store.published).toHaveLength(2);
      expect(store.published.map((e) => e.id)).toEqual(['exh-b', 'exh-d']);
    });

    it('should return empty array when no exhibitions are published', () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'exh-x', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'exh-y', status: ExhibitionStatus.Draft })
      ];

      expect(store.published).toHaveLength(0);
    });
  });

  describe('gallery entry prefers published exhibitions', () => {
    it('should pick the first published exhibition over drafts for default entry', () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'draft-first', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'published-first', status: ExhibitionStatus.Published }),
        makeExhibition({ id: 'published-second', status: ExhibitionStatus.Published })
      ];

      const entry = store.published[0] ?? store.exhibitions[0];
      expect(entry.id).toBe('published-first');
    });

    it('should fall back to first exhibition when none are published', () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'only-draft', status: ExhibitionStatus.Draft })
      ];

      const entry = store.published[0] ?? store.exhibitions[0];
      expect(entry.id).toBe('only-draft');
    });
  });
});
