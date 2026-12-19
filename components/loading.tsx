import { Scout } from './scout'
import styles from './loading.module.css'

type LoadingProps = {
  label?: string
  variant?: 'page' | 'cards' | 'form' | 'compact' | 'scan' | 'rows'
}

export function Loading({ label = 'Opening your field guide', variant = 'page' }: LoadingProps) {
  return (
    <div className={`${styles.loader} ${styles[variant]}`} role="status" aria-label={label}>
      {variant !== 'rows' && (
        <div className={styles.illustration} aria-hidden="true">
          <Scout />
          <span className={styles.caption}>
            {label}
            <span className={styles.dots}>
              <i />
              <i />
              <i />
            </span>
          </span>
        </div>
      )}
      {variant !== 'scan' && (
        <div className={styles.placeholders} aria-hidden="true">
          {Array.from({ length: variant === 'cards' ? 4 : variant === 'rows' ? 3 : 1 }, (_, i) => (
            <div key={i} className={styles.shape}>
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
