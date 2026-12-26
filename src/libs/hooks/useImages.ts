import { useQuery } from '@apollo/client/react';
import { GET_IMAGE_URLS } from '@/apollo/queries';
import { useMember } from './useMember';

/** Profile photos are private files: their ids become addresses that work for a few minutes. */
export const useImages = (fileIds: (string | null | undefined)[]) => {
	const isPlatform = useMember().memberType === 'SUPER_ADMIN';
	const ids = [...new Set(fileIds.filter((id): id is string => !!id))].sort().slice(0, 100);
	const { data } = useQuery(GET_IMAGE_URLS, { variables: { ids }, skip: isPlatform || !ids.length });
	return new Map(data?.getImageUrls.map((item) => [item.fileId, item.url]));
};
