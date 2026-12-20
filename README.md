# WEB Construtora — Gestão de Obras independente

Portabilidade do painel de gestão de obras para React/Vite, Firebase Authentication e Cloud Firestore. Hospedagem estática em HTTPS (Firebase Hosting, GitHub Pages, Netlify, Vercel ou servidor próprio). Não depende de login ChatGPT, Sites, D1 ou R2.

**Estado:** código de migração em preparação. A produção original não é alterada. O Firebase precisa ser configurado e os dados precisam ser exportados/importados. Não aponte usuários ao novo endereço antes dos testes.

## Instalação

1. Crie ou selecione um projeto Firebase da empresa. Recomenda-se um projeto novo para não sobrescrever regras do outro sistema. Ative Authentication > Sign-in method > E-mail/senha e Cloud Firestore.
2. Nas configurações do projeto, registre um aplicativo Web. Copie os quatro campos de configuração pública para um arquivo local .env, a partir de .env.example. Não use conta de serviço, senha ou chave privada no frontend.
3. Instale Node.js 20+ e execute, nesta pasta:

       npm install
       npm run check
       npm run build

4. Instale a CLI Firebase (npm install -g firebase-tools), execute firebase login, selecione o projeto da empresa usando firebase use --add e confira o ID antes de publicar. Faça revisão das regras antes de publicar. As regras fornecidas são fechadas e específicas das novas coleções; NÃO as publique sobre outro sistema sem combinar seus blocos de autorização.
5. No Firestore, crie a coleção webGestaoUsuarios, documento com o e-mail exato (minúsculo) do proprietário, campos role = owner e name = nome do proprietário (ambos string). O perfil proprietário é criado exclusivamente pelo console; nenhuma conta pode elevar o próprio perfil pelo aplicativo.
6. Execute firebase deploy --only firestore:rules,hosting. Para hospedagem alternativa, use o conteúdo de dist/ e adicione os domínios permitidos em Authentication > Settings > Authorized domains. O Firebase continua sendo o backend.
7. Crie a conta do proprietário pelo novo site, confirme o e-mail e entre. No botão Gerenciar usuários, autorize o e-mail do Danilo com perfil Administrador. Danilo cria a própria conta e confirma seu e-mail. Não há senha padrão ou compartilhada.

## Migrar os dados

- No site antigo, entre em Relatórios e backup e exporte o JSON completo. Guarde cópia local e privada.
- IDs de obras, responsáveis e vínculos já são compatíveis com os registros novos. O importador recusa sobrescrever IDs existentes.
- O backup antigo pode conter caminhos de fotos (/api/photos/...). Esses caminhos não são arquivos. As imagens precisam ser extraídas do site privado, comprimidas e adicionadas a um backup versão 2 (campo photos com IDs e data:image/jpeg;base64,..., registro foto = photo:ID). Não compartilhe esses arquivos no GitHub. O importador bloqueia backups com referências antigas sem anexos, para evitar perda silenciosa.
- Fotos novas são comprimidas e armazenadas separadamente no Firestore com limite de tamanho. A versão 2 de backup exporta os anexos junto com os registros. Backups contêm dados pessoais e financeiros: mantenha-os privados.
- A importação é feita pelo perfil Proprietário em Relatórios e backup. Teste primeiro em um projeto de homologação. A importação é em lotes; se uma falha ocorrer, verifique o que foi gravado antes de tentar novamente.
- Confira a quantidade de registros por tipo, valores financeiros, vínculos, ponto/GPS e acesso às fotos. Mantenha o sistema antigo disponível até validar a migração e combinar a data de corte.

## Permissões
O proprietário pode cadastrar ou revogar administradores e perfis de consulta. Administrador pode gerenciar todos os cadastros, incluindo financeiro. Consulta pode ler e exportar, mas não criar, editar ou apagar. As regras do Firestore devem ser implantadas e testadas antes de produção; um usuário não autorizado não deve acessar dados mesmo por chamadas diretas à API. O cadastro em Authentication por si só não libera o acesso aos dados.

## Portabilidade
O código está no GitHub. Configure as variáveis públicas correspondentes no provedor da hospedagem, execute npm run build e publique dist/. Para migrar o banco de dados, faça backup JSON privado ou exportação oficial do Firestore. A aplicação usa a rede para autenticar e salvar dados; não promete operação offline. A estimativa de materiais é baseada em parâmetros de rendimento, não em um serviço de IA externo.

## Validação necessária
Teste em Firebase de homologação: login de proprietário, administrador, consulta, conta sem autorização, criação e exclusão de registros, upload de foto, backup/restauração, permissões de dados no SDK, e funcionamento em celular e computador. O código não constitui uma implantação Firebase até que essas etapas estejam concluídas.
