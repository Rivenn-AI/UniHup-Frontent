'use client';

import { setNight, useNight } from '@/libs/theme';
import { Icon } from '../common/Icon';

/** One button: it shows the look that a press turns on. */
export function ThemeSwitch() {
	const isNight = useNight();
	return (
		<button
			className="theme"
			role="switch"
			aria-checked={isNight}
			aria-label="Night look"
			onClick={() => setNight(!isNight)}
		>
			<Icon name={isNight ? 'sun' : 'moon'} />
		</button>
	);
}
