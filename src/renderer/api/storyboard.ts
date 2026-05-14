import type {
  StoryboardListGraphInput,
  StoryboardSelectPageInput,
  StoryboardUpsertEdgeInput,
  StoryboardUpsertNodeInput,
} from '../../shared/types/storyboard'

export function listStoryboardGraph(input: StoryboardListGraphInput) {
  return window.atlas.storyboard.listGraph(input)
}

export function upsertStoryboardNode(input: StoryboardUpsertNodeInput) {
  return window.atlas.storyboard.upsertNode(input)
}

export function upsertStoryboardEdge(input: StoryboardUpsertEdgeInput) {
  return window.atlas.storyboard.upsertEdge(input)
}

export function selectStoryboardPage(input: StoryboardSelectPageInput) {
  return window.atlas.storyboard.selectPage(input)
}
