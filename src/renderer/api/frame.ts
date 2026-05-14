import type {
  FrameExtractAnchorsInput,
  FrameLoadInput,
  FrameSaveBriefInput,
} from '../../shared/types/frame'

export function loadFrame(input: FrameLoadInput) {
  return window.atlas.frame.load(input)
}

export function saveFrameBrief(input: FrameSaveBriefInput) {
  return window.atlas.frame.saveBrief(input)
}

export function extractFrameAnchors(input: FrameExtractAnchorsInput) {
  return window.atlas.frame.extractAnchors(input)
}
