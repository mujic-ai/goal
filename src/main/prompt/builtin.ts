import system from './templates/_system.tpl.md?raw'
import architectApiSuggest from './templates/architect/api-suggest.tpl.md?raw'
import architectFromContract from './templates/architect/from-contract.tpl.md?raw'
import architectTraceCheck from './templates/architect/trace-check.tpl.md?raw'
import brainstormClusterSuggest from './templates/brainstorm/cluster-suggest.tpl.md?raw'
import brainstormGenerateOutputs from './templates/brainstorm/generate-outputs.tpl.md?raw'
import brainstormStrongConclusion from './templates/brainstorm/strong-conclusion.tpl.md?raw'
import brainstormWeakConclusion from './templates/brainstorm/weak-conclusion.tpl.md?raw'
import decideLockContract from './templates/decide/lock-contract-句式.tpl.md?raw'
import decideMatrixPlace from './templates/decide/matrix-place.tpl.md?raw'
import decideSharedSourceDetect from './templates/decide/shared-source-detect.tpl.md?raw'
import frameExtractAnchors from './templates/frame/extract-anchors.tpl.md?raw'
import framePolishBrief from './templates/frame/polish-brief.tpl.md?raw'
import frameUnknownClarify from './templates/frame/unknown-clarify.tpl.md?raw'
import overviewStatusSummary from './templates/overview/status-summary.tpl.md?raw'
import overviewTraceCheck from './templates/overview/trace-check.tpl.md?raw'
import requirementAcceptanceSuggest from './templates/requirement-detail/acceptance-suggest.tpl.md?raw'
import requirementAttachExplain from './templates/requirement-detail/attach-explain.tpl.md?raw'
import requirementPrdFill from './templates/requirement-detail/prd-fill.tpl.md?raw'
import shipNextRoundPrompt from './templates/ship/next-round-prompt.tpl.md?raw'
import shipPreflightExplain from './templates/ship/preflight-explain.tpl.md?raw'
import shipRegenerateContract from './templates/ship/regenerate-contract.tpl.md?raw'
import storyboardBranchFill from './templates/storyboard/branch-fill.tpl.md?raw'
import storyboardSelectedPage from './templates/storyboard/selected-page.tpl.md?raw'
import storyboardThreeState from './templates/storyboard/three-state.tpl.md?raw'

export const SYSTEM_TEMPLATE_ID = '_system'

export const BUILTIN_TEMPLATES: Record<string, string> = {
  [SYSTEM_TEMPLATE_ID]: system,
  'overview/status-summary': overviewStatusSummary,
  'overview/trace-check': overviewTraceCheck,
  'frame/extract-anchors': frameExtractAnchors,
  'frame/polish-brief': framePolishBrief,
  'frame/unknown-clarify': frameUnknownClarify,
  'brainstorm/cluster-suggest': brainstormClusterSuggest,
  'brainstorm/strong-conclusion': brainstormStrongConclusion,
  'brainstorm/weak-conclusion': brainstormWeakConclusion,
  'brainstorm/generate-outputs': brainstormGenerateOutputs,
  'requirement-detail/prd-fill': requirementPrdFill,
  'requirement-detail/acceptance-suggest': requirementAcceptanceSuggest,
  'requirement-detail/attach-explain': requirementAttachExplain,
  'decide/shared-source-detect': decideSharedSourceDetect,
  'decide/matrix-place': decideMatrixPlace,
  'decide/lock-contract-句式': decideLockContract,
  'architect/from-contract': architectFromContract,
  'architect/trace-check': architectTraceCheck,
  'architect/api-suggest': architectApiSuggest,
  'storyboard/three-state': storyboardThreeState,
  'storyboard/branch-fill': storyboardBranchFill,
  'storyboard/selected-page': storyboardSelectedPage,
  'ship/regenerate-contract': shipRegenerateContract,
  'ship/preflight-explain': shipPreflightExplain,
  'ship/next-round-prompt': shipNextRoundPrompt,
}
