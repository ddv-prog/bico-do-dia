import { BuscaPage } from '../pages/BuscaPage.js';
import { PerfilPrestadorPage } from '../pages/PerfilPrestadorPage.js';
import { AuthPage } from '../pages/AuthPage.js';
import { MeuPerfilPage } from '../pages/MeuPerfilPage.js';
import { AdminPage } from '../pages/AdminPage.js';

/** As 5 telas do MVP (a quinta é a moderação de categorias, só para administrador). "AuthPage" aparece duas vezes: uma aba para entrar, outra para criar conta. */
export const ROTA_INICIAL = '/busca';

export const ROTAS = [
  { caminho: '/busca', pagina: BuscaPage, acesso: 'publico' },
  { caminho: '/prestador/:id', pagina: PerfilPrestadorPage, acesso: 'publico' },
  { caminho: '/entrar', pagina: AuthPage, acesso: 'visitante', opcoes: { aba: 'entrar' } },
  { caminho: '/cadastro', pagina: AuthPage, acesso: 'visitante', opcoes: { aba: 'cadastro' } },
  { caminho: '/meu-perfil', pagina: MeuPerfilPage, acesso: 'logado' },
  { caminho: '/admin', pagina: AdminPage, acesso: 'admin' },
];
