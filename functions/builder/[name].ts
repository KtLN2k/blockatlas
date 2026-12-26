import { page } from '../../server/pages';
export const onRequestGet: PagesFunction<never> = ({ request, env }) => page(request as Request, env);
