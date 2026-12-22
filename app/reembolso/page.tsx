import { REEMBOLSO } from '@/lib/legal-copy'
import { criarPaginaLegal } from '@/lib/legal-route'

const { generateMetadata, Pagina } = criarPaginaLegal(REEMBOLSO, '/reembolso')

export { generateMetadata }
export default Pagina
