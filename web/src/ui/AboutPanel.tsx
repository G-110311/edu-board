import { useEffect, useState } from 'react';
import { getDesktopBridge, type DesktopUpdateState } from '../harness/desktopBridge';

const APP_VERSION = __APP_VERSION__;

interface Props {
  notify: (msg: string, kind?: 'info' | 'error') => void;
}

export function AboutPanel({ notify }: Props) {
  const desktopBridge = getDesktopBridge();
  const [update, setUpdate] = useState<DesktopUpdateState | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!desktopBridge?.getUpdateState) return;
    void desktopBridge.getUpdateState().then(setUpdate).catch(() => undefined);
    return desktopBridge.onUpdateStatus?.(setUpdate);
  }, [desktopBridge]);

  const isDownloading = Boolean(
    update &&
      ['downloading', 'download-starting', 'fetching-patch', 'downloading-patch', 'downloading-full-bundle', 'download-progress', 'applying-patch', 'decompressing', 'extracting'].includes(
        update.status,
      ),
  );

  const runUpdateAction = async (action: 'checkForUpdate' | 'downloadUpdate' | 'applyUpdate') => {
    if (!desktopBridge || !desktopBridge[action] || busy) return;
    setBusy(true);
    try {
      if (action === 'applyUpdate') {
        const result = await desktopBridge.applyUpdate?.();
        if (result && !result.ok && result.message) notify(result.message, 'error');
      } else {
        const result = action === 'checkForUpdate'
          ? await desktopBridge.checkForUpdate?.()
          : await desktopBridge.downloadUpdate?.();
        if (!result) return;
        setUpdate(result);
        if (result.error) notify(result.message || result.error, 'error');
        else if (result.updateReady) notify('新版本已准备就绪，重启应用即可生效');
        else if (result.message) notify(result.message);
      }
    } catch (error) {
      notify(`更新操作失败：${error instanceof Error ? error.message : String(error)}`, 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="about-panel">
      <section className="harness-card">
        <div className="update-title">
          <strong>EduBoard</strong>
          <span className="version-pill">v{update?.currentVersion || APP_VERSION}</span>
        </div>
        <p>写写画画就能出题的教师白板与教研工作台。</p>
        <p>开源许可：GNU AGPL-3.0</p>
      </section>

      {desktopBridge && (
        <section className="harness-card update-card">
          <div className="update-info">
            <div className="update-title">
              <strong>桌面端更新</strong>
              {update?.updateAvailable && update.latestVersion && (
                <span className="version-new">新版本 v{update.latestVersion}</span>
              )}
            </div>
            <p>{update?.message || (update?.supported ? '可以检查更新。' : '尚未配置此应用的更新源。')}</p>
            {isDownloading && (
              <div className="update-loading" role="status" aria-live="polite">
                <span className="spinner" aria-hidden="true" />
                <span>正在下载并准备新版本，请稍候…</span>
              </div>
            )}
          </div>
          {update?.supported && (
            <div className="update-actions">
              {update.updateReady ? (
                <button type="button" className="btn-primary btn-sm" disabled={busy} onClick={() => void runUpdateAction('applyUpdate')}>
                  立即重启并更新
                </button>
              ) : update.updateAvailable ? (
                <button type="button" className="btn-primary btn-sm" disabled={busy || isDownloading} onClick={() => void runUpdateAction('downloadUpdate')}>
                  {isDownloading ? '正在下载…' : '下载更新'}
                </button>
              ) : (
                <button type="button" className="btn-plain btn-sm" disabled={busy || update.status === 'checking'} onClick={() => void runUpdateAction('checkForUpdate')}>
                  {update.status === 'checking' ? '检查中…' : '检查更新'}
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
