export function publishedVersion(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value.trim() : undefined
}

// 品牌标识 / 数字展示：当前项目存在时只显示该项目版本；宿主版本只用于无项目的宿主范围。
export function brandVersion(projectLabel: string | undefined, version: unknown, hostVersion: unknown, hostLabel: string) {
  return {
    label: projectLabel ?? hostLabel,
    version: publishedVersion(projectLabel !== undefined ? version : hostVersion),
  }
}
export interface ProjectVersionStatus { state: 'idle' | 'checking' | 'current' | 'available' | 'error'; latest?: string }

export interface ProjectVersionSnapshot {
  version?: string
  status?: ProjectVersionStatus
  available: boolean
}

// 数字展示：仅记住每个项目确认的版本元数据；重挂载/重试不抹掉已发现更新。
export function mergeProjectVersion(previous: ProjectVersionSnapshot | undefined, version: unknown, status?: ProjectVersionStatus): ProjectVersionSnapshot {
  const reported = publishedVersion(version)
  const changed = !!reported && !!previous?.version && reported !== previous.version
  const base = changed ? undefined : previous
  const next = {
    version: reported ?? previous?.version,
    status: status ?? base?.status,
    available: status?.state === 'current' ? false : status?.state === 'available' || base?.available === true,
  }
  return previous && previous.version === next.version && previous.available === next.available &&
    previous.status?.state === next.status?.state && previous.status?.latest === next.status?.latest ? previous : next
}

export function restoreProjectVersion(storage: Pick<Storage, 'getItem'> | undefined, key: string): ProjectVersionSnapshot | undefined {
  try {
    const raw = storage?.getItem(key)
    if (!raw || raw.length > 2048) return
    const value = JSON.parse(raw)
    const version = publishedVersion(value.version)
    if (!version || typeof value.available !== 'boolean') return
    const latest = publishedVersion(value.status?.latest)
    return { version, available: value.available, status: { state: value.available ? 'available' : 'idle', ...(latest ? { latest } : {}) } }
  } catch { return }
}

export function saveProjectVersion(storage: Pick<Storage, 'setItem'> | undefined, key: string, value: ProjectVersionSnapshot) {
  try { storage?.setItem(key, JSON.stringify(value)) } catch { /* 无存储时保留本次会话内存状态。 */ }
}
