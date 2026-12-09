// 그림 스타일 고르기(2026-12-09 사용자 「이미지들이 너무 짜쳐 · 스타일 여러 개 선택」). 이름만 보고는 고를 수 없어서 같은 샘플 캐릭터를
// 스타일마다 뽑은 작은 그림(app/public/styles/<id>.jpg — 개인 계정과 상관없는 샘플)을 같이 보인다. 표는 server/src/brand/artStyle.ts 하나
import { ART_STYLES } from '../../../server/src/brand/artStyle.ts';

/** compact: 좁은 칸(캐릭터 만들기)용 — 그림을 작게, 설명은 툴팁으로 */
export function StylePicker({ value, max, onChange, label, compact }: { value: string[]; max: number; onChange: (ids: string[]) => void; label?: string; compact?: boolean }) {
  const pick = (id: string) => {
    if (max === 1) return onChange([id]);
    const on = value.includes(id);
    onChange(on ? value.filter((v) => v !== id) : [...value, id]);
  };
  return (
    <div className={`style-picker${compact ? ' compact' : ''}`} role="group" aria-label={label ?? '그림 스타일'}>
      {ART_STYLES.map((s) => {
        const at = value.indexOf(s.id);
        const on = at >= 0;
        return (
          <button
            type="button"
            key={s.id}
            className={`style-card${on ? ' on' : ''}`}
            aria-pressed={on}
            disabled={!on && max > 1 && value.length >= max}
            onClick={() => pick(s.id)}
            title={s.desc}
          >
            <img src={`/styles/${s.id}.jpg`} alt="" loading="lazy" width={160} height={160} />
            <span className="style-name">
              {s.ko}
              {s.medium === '3d' && <span className="style-tag">3D</span>}
            </span>
            {!compact && <span className="style-desc">{s.desc}</span>}
            {on && max > 1 && <span className="style-order">{at === 0 ? '기본' : at + 1}</span>}
          </button>
        );
      })}
    </div>
  );
}
