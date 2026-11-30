// 원고로 바로(FR-OP-6 · 2026-11-30): 대외활동 할 일에서 「이 할 일로 카드 만들기」로 왔을 때(#/make?task=N).
// 공지 글은 「무엇을 만들지」를 알려 주는 글이라 소재로 넣지 않고 참고로만 보인다 — 카드에 담을 내용(정책 안내문 · 내 메모)은 사용자가 붙여 넣는다.
// 메모에는 확인된 할 일 칸(활동 · 할 일 · 형식)을 넣어 둔다. 다 만든 세트는 그 할 일에 이어 업로드 준비에서 필수 표기를 확인한다
import { useEffect, useState } from 'react';
import { loadError } from '../loadError.ts';

const taskFromHash = (): number | null => {
  const v = new URLSearchParams(window.location.hash.split('?')[1] ?? '').get('task');
  return v !== null && /^\d+$/.test(v) ? Number(v) : null;
};

export interface TaskInfo {
  title: string;
  activity: string;
  format: string | null;
  deliverable: string | null;
  marks: string[];
  notice: string | null;
  checked: boolean;
}

interface View {
  activities: Array<{ id: number; name: string; marks: string[] }>;
  notices: Array<{ id: number; body: string }>;
  tasks: Array<{ id: number; activityId: number; noticeId: number | null; title: string; format: string | null; deliverable: string | null; marks: Array<{ text: string }>; checkedAt: string | null }>;
}

export function useActivityTask(prefillMemo: (memo: string) => void) {
  const [taskId, setTaskId] = useState<number | null>(taskFromHash);
  const [info, setInfo] = useState<TaskInfo | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const onHash = () => setTaskId(taskFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    if (taskId === null) return;
    fetch('/api/activities')
      .then((r) => r.json() as Promise<View>)
      .then((v) => {
        const t = v.tasks.find((x) => x.id === taskId);
        if (!t) return setInfo(null);
        const a = v.activities.find((x) => x.id === t.activityId);
        // 서버 검사(markKey)와 같게 공백 · 따옴표를 무시하고 겹친 것을 하나로
        const key = (s: string) => s.normalize('NFC').replace(/[\s「」『』"'“”‘’]+/g, '').toLowerCase();
        const marks = [...new Map([...(a?.marks ?? []), ...t.marks.map((m) => m.text)].map((m) => [key(m), m.trim().replace(/^[「『"'“‘]+|[」』"'”’]+$/g, '')] as const)).values()];
        setInfo({ title: t.title, activity: a?.name ?? '', format: t.format, deliverable: t.deliverable, marks, notice: v.notices.find((n) => n.id === t.noticeId)?.body ?? null, checked: t.checkedAt !== null });
        prefillMemo([`대외활동: ${a?.name ?? ''}`, `할 일: ${t.title}`, t.format ? `형식: ${t.format}` : null].filter(Boolean).join(' · '));
      })
      .catch(() => setInfo(null));
    // 할 일이 바뀔 때만 — prefillMemo 는 부를 때마다 새 함수다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [taskId]);

  const forget = () => {
    setTaskId(null);
    window.history.replaceState(null, '', '#/make');
  };
  /** 다 만든 세트를 그 할 일에 잇는다. 실패해도 세트는 그대로 */
  const link = (setId: number) => {
    if (taskId === null) return;
    const id = taskId;
    fetch(`/api/activities/tasks/${id}/set`, { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ setId }) })
      .then(async (r) => {
        if (!r.ok) throw new Error(((await r.json()) as { error?: string }).error ?? '잇지 못했어요.');
        setNotice(`대외활동 할 일 「${info?.title ?? ''}」에 이었어요 — 업로드 준비에서 필수 표기가 캡션에 들어갔는지 확인해요.`);
        forget();
      })
      .catch((e: unknown) => setNotice(loadError(e, '세트는 만들었지만 대외활동 할 일에 잇지')));
  };
  // 할 일을 떼면(잇지 않기 · 이은 뒤) 정보도 숨긴다 — effect 안에서 상태를 지우지 않고 여기서 가린다
  return { taskId, info: taskId === null ? null : info, notice, link, forget };
}
