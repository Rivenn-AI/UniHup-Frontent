import Image from 'next/image';
import { Logo } from '../common/ui';

/** The pages before the site opens: the UniHub bird beside the form, on a phone only its small logo. */
export function Entry({ children }: { children: React.ReactNode }) {
	return (
		<main className="entry">
			<div className="entry__art">
				<Image src="/logo.png" alt="" width={326} height={565} loading="eager" />
				<p className="entry__name">UniHub</p>
				<p>Your timetable, attendance and grades in one place.</p>
			</div>
			<div className="entry__side">
				<div className="entry__form">
					<p className="entry__logo">
						<Logo height={96} />
					</p>
					{children}
				</div>
			</div>
		</main>
	);
}
