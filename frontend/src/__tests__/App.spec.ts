import { mount } from '@vue/test-utils';
import { createPinia, setActivePinia } from 'pinia';
import { createRouter, createMemoryHistory } from 'vue-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Component } from 'vue';
import App from '@/App.vue';
import { ExhibitionStatus } from '@/types/enums';
import type { Exhibition } from '@/types/exhibition';
import { useExhibitionStore } from '@/stores/exhibition';

vi.mock('@/api/storage', () => ({
  exhibitionRepository: { list: vi.fn().mockResolvedValue([]), save: vi.fn().mockResolvedValue(undefined) },
  annotationRepository: { list: vi.fn().mockResolvedValue([]), save: vi.fn().mockResolvedValue(undefined) },
  artifactRepository: { list: vi.fn().mockResolvedValue([]), save: vi.fn().mockResolvedValue(undefined) },
  tourRepository: { list: vi.fn().mockResolvedValue([]), save: vi.fn().mockResolvedValue(undefined) }
}));

vi.mock('@/stores/artifact', () => ({
  useArtifactStore: vi.fn().mockReturnValue({ artifacts: [], load: vi.fn().mockResolvedValue(undefined) })
}));
vi.mock('@/stores/annotation', () => ({
  useAnnotationStore: vi.fn().mockReturnValue({ load: vi.fn().mockResolvedValue(undefined) })
}));
vi.mock('@/stores/tour', () => ({
  useTourStore: vi.fn().mockReturnValue({ tours: [{ id: 'tour-1' }], load: vi.fn().mockResolvedValue(undefined) })
}));

const NConfigProviderStub: Component = { template: '<div data-test="n-config-provider"><slot /></div>' };
const NMessageProviderStub: Component = { template: '<div data-test="n-message-provider"><slot /></div>' };
const NSpinStub: Component = { props: ['size'], template: '<div data-test="n-spin" />' };
const RouterLinkStub: Component = { props: ['to'], template: '<a :href="to" data-test="router-link"><slot /></a>' };
const RouterViewStub: Component = { template: '<div data-test="router-view" />' };

function makeExhibition(overrides: Partial<Exhibition> = {}): Exhibition {
  return {
    id: 'exh-1',
    title: '',
    intro: '',
    curator: '',
    artifactIds: [],
    themeColor: '#173f35',
    backgroundMusicUrl: '',
    status: ExhibitionStatus.Draft,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides
  };
}

function buildRouter() {
  return createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', component: { template: '<div>root</div>' } },
      { path: '/exhibitions/:id', component: { template: '<div>gallery</div>' } },
      { path: '/manage/exhibitions', component: { template: '<div>manage</div>' } },
      { path: '/manage/artifacts', component: { template: '<div>artifacts</div>' } },
      { path: '/manage/tours/:id', component: { template: '<div>tours</div>' } }
    ]
  });
}

beforeEach(() => {
  setActivePinia(createPinia());
});

describe('App.vue navigation links (galleryPath)', () => {
  it('should point to the first published exhibition when one exists', async () => {
    const store = useExhibitionStore();
    store.load = vi.fn().mockResolvedValue(undefined);
    store.exhibitions = [
      makeExhibition({ id: 'draft-1', status: ExhibitionStatus.Draft }),
      makeExhibition({ id: 'pub-hero', status: ExhibitionStatus.Published })
    ];

    const router = buildRouter();
    router.push('/manage/exhibitions');
    const wrapper = mount(App, {
      global: {
        plugins: [router],
        stubs: {
          'n-config-provider': NConfigProviderStub,
          'n-message-provider': NMessageProviderStub,
          'n-spin': NSpinStub,
          RouterLink: RouterLinkStub,
          RouterView: RouterViewStub
        }
      }
    });

    await wrapper.vm.$nextTick();
    const links = wrapper.findAll('[data-test="router-link"]');
    const galleryLink = links.find((el) => el.text().includes('3D展厅'));
    expect(galleryLink).toBeDefined();
    expect(galleryLink?.attributes('href')).toBe('/exhibitions/pub-hero');
  });

  it('should fall back to / when no exhibition is published', async () => {
    const store = useExhibitionStore();
    store.load = vi.fn().mockResolvedValue(undefined);
    store.exhibitions = [
      makeExhibition({ id: 'only-draft', status: ExhibitionStatus.Draft })
    ];

    const router = buildRouter();
    router.push('/manage/exhibitions');
    const wrapper = mount(App, {
      global: {
        plugins: [router],
        stubs: {
          'n-config-provider': NConfigProviderStub,
          'n-message-provider': NMessageProviderStub,
          'n-spin': NSpinStub,
          RouterLink: RouterLinkStub,
          RouterView: RouterViewStub
        }
      }
    });

    await wrapper.vm.$nextTick();
    const links = wrapper.findAll('[data-test="router-link"]');
    const galleryLink = links.find((el) => el.text().includes('3D展厅'));
    expect(galleryLink?.attributes('href')).toBe('/');
  });

  it('should not pick a draft exhibition over a published one for navigation', async () => {
    const store = useExhibitionStore();
    store.load = vi.fn().mockResolvedValue(undefined);
    store.exhibitions = [
      makeExhibition({ id: 'first-draft', status: ExhibitionStatus.Draft }),
      makeExhibition({ id: 'second-draft', status: ExhibitionStatus.Draft }),
      makeExhibition({ id: 'only-published', status: ExhibitionStatus.Published })
    ];

    const router = buildRouter();
    router.push('/manage/artifacts');
    const wrapper = mount(App, {
      global: {
        plugins: [router],
        stubs: {
          'n-config-provider': NConfigProviderStub,
          'n-message-provider': NMessageProviderStub,
          'n-spin': NSpinStub,
          RouterLink: RouterLinkStub,
          RouterView: RouterViewStub
        }
      }
    });

    await wrapper.vm.$nextTick();
    const links = wrapper.findAll('[data-test="router-link"]');
    const galleryLink = links.find((el) => el.text().includes('3D展厅'));
    expect(galleryLink?.attributes('href')).toContain('only-published');
    expect(galleryLink?.attributes('href')).not.toContain('draft');
  });
});
