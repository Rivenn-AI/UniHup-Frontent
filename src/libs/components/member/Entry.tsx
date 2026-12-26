import Image from 'next/image';
import Link from 'next/link';
import { Logo } from '../common/ui';

const photos = ['campus', 'students', 'friends'];

/** The pages before the site opens: the logo above the form, and beside it pictures of university life on wide screens. */
export function Entry({ children }: { children: React.ReactNode }) {
	return (
		<main className="entry">
			<div className="entry__art">
				{photos.map((name) => (
					<div key={name}>
						<Image src={`/${name}.webp`} alt="" fill sizes="(max-width: 640px) 1px, 50vw" />
					</div>
				))}
			</div>
			<div className="entry__side">
				<div className="entry__form">
					<Link className="entry__logo" href="/welcome">
						<Logo height={96} />
					</Link>
					{children}
				</div>
			</div>
		</main>
	);
}
