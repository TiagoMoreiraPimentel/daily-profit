import { TERMOS } from '@/lib/legal-copy'
import { criarPaginaLegal } from '@/lib/legal-route'

const { generateMetadata, Pagina } = criarPaginaLegal(TERMOS, '/termos')

export { generateMetadata }
export default Pagina
