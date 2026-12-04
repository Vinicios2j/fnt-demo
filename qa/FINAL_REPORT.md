# Relatório QA — FNT CNC Industrial (demo) — 2026-12-03

Escopo enxuto, a pedido (prioridade: velocidade). Script: `qa/smoke.mjs` (Playwright, Chromium headless).

| Verificação | Resultado |
|---|---|
| Build de produção (`npm run build`) | OK (aviso: bundle de 895 kB por causa do Three.js; não bloqueia) |
| Desktop 1440x900 com `?forcar3d=1` (5 etapas do scroll) | OK, 0 erros no console |
| Desktop: alternativa leve sem GPU (SwiftShader) | OK, SVG carregado |
| Mobile 390x844, 3D e alternativa | OK, sem rolagem horizontal |
| Menu mobile (abrir + navegar) | OK |
| Reduced motion (placa montada, estática) | OK |
| noindex, aviso de demonstração, links do WhatsApp (3) e do Instagram (2) | OK |

Bugs visuais corrigidos: BUG-01, a placa era cortada à direita (câmera reposicionada); BUG-02, o título do hero quebrava palavra por palavra (largura máxima ajustada); BUG-03, no mobile a placa ficava sobre o texto do hero (área do canvas reduzida).

Não executado: testes unitários, Lighthouse e testes em GPU real (o headless usa renderização por software).
Status: **APROVADO COM RESSALVAS**: falta validar a cena 3D numa GPU real.
Evidências: `qa/evidence/*.png`
