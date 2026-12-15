// Entrada da galeria sem importar o editor, os modos ou as aulas.
export { createEmptyProject } from './core/project'
export {
  adoptCloudProjectThumbs,
  discardImportedProjectSnapshot,
  importProjectSnapshot,
  listProjectSummariesLightForCloud,
  loadProjectAssetsSnapshotForCloud,
  loadProjectSnapshotForCloud,
  loadProjectSummaryForCloud,
  loadProjectThumbForCloud,
  restoreProjectFromCloud,
  validateCloudProjectSnapshot,
} from './projects/importSnapshot'
export { ProjectList } from './projects/ProjectList'
export { isProjectOpenAnywhere, setStudioCloudMirror } from './state/persistence'
export { createLocalPersistenceAdapter } from './state/projectStore'
export { setStudioStorageNamespace } from './storageNamespace'
export { StudioHostChromeProvider } from './studio/host-chrome'
