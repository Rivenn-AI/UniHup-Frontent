/* Photos come from signed addresses of the storage: a plain <img> is enough. */
/* eslint-disable @next/next/no-img-element */
export function Avatar({ name, src, size = 44 }: { name: string; src?: string; size?: number }) {
	return (
		<span className="avatar" style={{ width: size, height: size, fontSize: size * 0.4 }} aria-hidden="true">
			{src ? <img src={src} alt="" /> : name.charAt(0).toUpperCase()}
		</span>
	);
}
