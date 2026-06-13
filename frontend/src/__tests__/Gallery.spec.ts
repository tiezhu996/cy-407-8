import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Component } from 'vue';
import Gallery from '@/pages/Gallery.vue';
import { ExhibitionStatus } from '@/types/enums';
import type { Exhibition } from '@/types/exhibition';
import { useExhibitionStore } from '@/stores/exhibition';

vi.mock('@/api/storage', () => ({
  exhibitionRepository: {
    list: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  },
  annotationRepository: {
    list: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  },
  artifactRepository: {
    list: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  },
  tourRepository: {
    list: vi.fn().mockResolvedValue([]),
    save: vi.fn().mockResolvedValue(undefined),
    remove: vi.fn().mockResolvedValue(undefined)
  }
}));

vi.mock('@/stores/artifact', () => ({
  useArtifactStore: vi.fn().mockReturnValue({
    artifacts: [],
    getById: vi.fn().mockReturnValue(undefined)
  })
}));

vi.mock('@/stores/annotation', () => ({
  useAnnotationStore: vi.fn().mockReturnValue({
    byArtifactId: vi.fn().mockReturnValue([])
  })
}));

vi.mock('@/stores/tour', () => ({
  useTourStore: vi.fn().mockReturnValue({
    tours: [],
    byExhibitionId: vi.fn().mockReturnValue([])
  })
}));

vi.mock('@/hooks/useThreeScene', () => ({
  useThreeScene: vi.fn().mockReturnValue({
    ready: { value: false },
    scene: { value: null },
    camera: { value: null },
    renderer: { value: null },
    controls: { value: null },
    render: vi.fn(),
    setCameraView: vi.fn(),
    addFrameCallback: vi.fn().mockReturnValue(() => undefined)
  })
}));

vi.mock('@/utils/model-loader', () => ({
  createGalleryHall: vi.fn().mockReturnValue({ add: vi.fn() }),
  loadArtifactObject: vi.fn().mockResolvedValue({ userData: {}, position: { set: vi.fn() }, rotation: { y: 0 } })
}));

vi.mock('@/utils/renderer', () => ({
  disposeObject3D: vi.fn()
}));

vi.mock('@/utils/tour-player', () => ({
  createTourPlayer: vi.fn().mockReturnValue({ play: vi.fn(), pause: vi.fn(), stop: vi.fn() })
}));

const NResultStub: Component = {
  props: ['status', 'title', 'description'],
  template:
    '<div data-test="n-result" :data-status="status" :data-title="title" :data-description="description"><slot name="footer" /></div>'
};
const NTagStub: Component = { props: ['bordered'], template: '<span data-test="n-tag"><slot /></span>' };
const NButtonStub: Component = {
  props: ['secondary', 'quaternary', 'size', 'type'],
  template: '<button data-test="n-button"><slot /></button>'
};

const SceneCanvasStub: Component = {
  template: '<div data-test="scene-canvas"><slot /></div>'
};
const ArtifactPanelStub: Component = {
  props: ['artifact', 'annotations'],
  template: '<div data-test="artifact-panel" />'
};

function makeExhibition(overrides: Partial<Exhibition> = {}): Exhibition {
  return {
    id: 'exh-default',
    title: '默认展览',
    intro: '默认简介',
    curator: '默认策展人',
    artifactIds: [],
    themeColor: '#173f35',
    backgroundMusicUrl: '',
    status: ExhibitionStatus.Draft,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  };
}

async function mountGallery(initialPath = '/') {
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: Gallery },
      { path: '/exhibitions/:id', component: Gallery },
      { path: '/manage/exhibitions', component: { template: '<div>manage</div>' } }
    ]
  });
  await router.push(initialPath);
  await router.isReady();

  const wrapper = mount(
    {
      template: '<RouterView />'
    },
    {
      global: {
        plugins: [router],
        stubs: {
          'n-result': NResultStub,
          'n-tag': NTagStub,
          'n-button': NButtonStub,
          SceneCanvas: SceneCanvasStub,
          ArtifactPanel: ArtifactPanelStub,
          RouterLink: { template: '<a :href="to"><slot /></a>', props: ['to'] }
        }
      }
    }
  );

  return { router, wrapper };
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('Gallery.vue (component-level integration)', () => {
  describe('root path / with loaded store', () => {
    it('should render the first published exhibition when multiple exist', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'draft-1', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'pub-1', title: '已发布展1', status: ExhibitionStatus.Published }),
        makeExhibition({ id: 'pub-2', title: '已发布展2', status: ExhibitionStatus.Published })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/');
      await wrapper.vm.$nextTick();

      expect(wrapper.find('[data-test="n-result"]').exists()).toBe(false);
      expect(wrapper.find('.gallery-page').exists()).toBe(true);
      expect(wrapper.find('.page-head h1').text()).toBe('已发布展1');
    });

    it('should show empty warning when no exhibitions are published', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'draft-only', status: ExhibitionStatus.Draft })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/');
      await wrapper.vm.$nextTick();

      const result = wrapper.find('[data-test="n-result"]');
      expect(result.exists()).toBe(true);
      expect(result.attributes('data-status')).toBe('warning');
      expect(result.attributes('data-title')).toBe('暂无已发布展览');
      expect(result.attributes('data-description')).toContain('没有已发布');
      expect(wrapper.find('.gallery-page').exists()).toBe(false);
    });

    it('should show 404 when there are no exhibitions at all', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [];
      store.loaded = true;

      const { wrapper } = await mountGallery('/');
      await wrapper.vm.$nextTick();

      const result = wrapper.find('[data-test="n-result"]');
      expect(result.exists()).toBe(true);
      expect(result.attributes('data-status')).toBe('404');
      expect(result.attributes('data-title')).toBe('展览不存在');
    });
  });

  describe('explicit id path /exhibitions/:id', () => {
    it('should render exhibition when target id is published', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'target-pub', title: '目标已发布', status: ExhibitionStatus.Published }),
        makeExhibition({ id: 'other-pub', title: '其他已发布', status: ExhibitionStatus.Published })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/exhibitions/target-pub');
      await wrapper.vm.$nextTick();

      expect(wrapper.find('.gallery-page').exists()).toBe(true);
      expect(wrapper.find('.page-head h1').text()).toBe('目标已发布');
    });

    it('should show draft warning when target id is a draft', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'draft-target', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'other-pub', status: ExhibitionStatus.Published })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/exhibitions/draft-target');
      await wrapper.vm.$nextTick();

      const result = wrapper.find('[data-test="n-result"]');
      expect(result.exists()).toBe(true);
      expect(result.attributes('data-status')).toBe('warning');
      expect(result.attributes('data-title')).toBe('展览未发布');
      expect(result.attributes('data-description')).toContain('草稿');
      expect(wrapper.find('.gallery-page').exists()).toBe(false);
    });

    it('should not fall back to another published exhibition when the requested id is draft', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'draft-target', title: '草稿目标', status: ExhibitionStatus.Draft }),
        makeExhibition({ id: 'other-pub', title: '其他已发布', status: ExhibitionStatus.Published })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/exhibitions/draft-target');
      await wrapper.vm.$nextTick();

      expect(wrapper.find('.gallery-page').exists()).toBe(false);
      expect(wrapper.find('.page-head h1').exists()).toBe(false);
    });

    it('should show 404 when requested id does not exist', async () => {
      const store = useExhibitionStore();
      store.exhibitions = [
        makeExhibition({ id: 'exists', status: ExhibitionStatus.Published })
      ];
      store.loaded = true;

      const { wrapper } = await mountGallery('/exhibitions/does-not-exist');
      await wrapper.vm.$nextTick();

      const result = wrapper.find('[data-test="n-result"]');
      expect(result.exists()).toBe(true);
      expect(result.attributes('data-status')).toBe('404');
    });
  });
});
