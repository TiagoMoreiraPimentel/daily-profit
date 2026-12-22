import { PRIVACIDADE } from '@/lib/legal-copy'
import { criarPaginaLegal } from '@/lib/legal-route'

const { generateMetadata, Pagina } = criarPaginaLegal(PRIVACIDADE, '/privacidade')

export { generateMetadata }
export default Pagina
