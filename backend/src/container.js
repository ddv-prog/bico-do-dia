import { PasswordHasher } from './utils/PasswordHasher.js';
import { UsuarioRepository } from './repositories/UsuarioRepository.js';
import { PrestadorRepository } from './repositories/PrestadorRepository.js';
import { CategoriaRepository } from './repositories/CategoriaRepository.js';
import { ServicoRepository } from './repositories/ServicoRepository.js';
import { AuthService } from './services/AuthService.js';
import { CategoriaService } from './services/CategoriaService.js';
import { PrestadorService } from './services/PrestadorService.js';
import { UsuarioService } from './services/UsuarioService.js';
import { TokenService } from './services/TokenService.js';
import { Autenticador } from './hooks/Autenticador.js';
import { AuthController } from './controllers/AuthController.js';
import { CategoriaController } from './controllers/CategoriaController.js';
import { PrestadorController } from './controllers/PrestadorController.js';
import { UsuarioController } from './controllers/UsuarioController.js';

/**
 * "Raiz de composição": o único lugar que cria os objetos e liga uns aos outros.
 * Cada classe recebe o que precisa pelo construtor (injeção de dependência),
 * o que torna fácil trocar o banco nos testes.
 */
export function criarContainer({ db, config, jwt }) {
  const passwordHasher = new PasswordHasher(config.bcryptCusto);

  const usuarioRepository = new UsuarioRepository(db);
  const prestadorRepository = new PrestadorRepository(db);
  const categoriaRepository = new CategoriaRepository(db);
  const servicoRepository = new ServicoRepository(db);

  const tokenService = new TokenService(jwt);
  const authService = new AuthService({ db, usuarioRepository, prestadorRepository, categoriaRepository, passwordHasher });
  const categoriaService = new CategoriaService({ categoriaRepository });
  const usuarioService = new UsuarioService({ usuarioRepository });
  const prestadorService = new PrestadorService({
    db, usuarioRepository, prestadorRepository, categoriaRepository, servicoRepository,
  });

  return {
    autenticador: new Autenticador({ usuarioRepository }),
    controllers: {
      auth: new AuthController({ authService, tokenService, prestadorService }),
      categorias: new CategoriaController({ categoriaService }),
      prestadores: new PrestadorController({ prestadorService }),
      usuarios: new UsuarioController({ usuarioService }),
    },
  };
}
