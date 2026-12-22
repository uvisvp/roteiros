# Leitor de documentos no aparelho

Lê o texto de uma foto (licença sanitária, certidão do CRF, AVCB, DANFE) no próprio aparelho. A imagem não sai do equipamento.
Só reconhece caracteres; a extração dos campos continua em `drogaria-ocr-tools.js` e a equipe confere antes de aplicar.

- `1/leitor.js` — prepara a imagem, chama o worker e monta as linhas.
- `1/trabalho.js` — worker que abre os modelos e calcula.
- `1/ort.js`, `1/ort.wasm.gz` — ONNX Runtime Web 1.31.1 (Microsoft, licença MIT).
- `1/det.onnx.gz`, `1/rec.onnx.gz`, `1/dic.txt` — PP-OCR (PaddleOCR, licença Apache 2.0): detecção e leitura do alfabeto latino, com os pesos guardados em 8 bits.
- `ponte.js` — entra em todos os roteiros (bloco `rec--leitor.js`): responde pelo mesmo contrato do leitor anterior (Tesseract) e volta a ele, pela internet, se este não puder ser usado.
- `conferencia.js` — entra junto com a ponte: mostra de que página e trecho saiu cada dado, a confirmação campo a campo, o QR Code e o aviso de tipo do documento. Só mostra; quem confirma é a equipe.
- `bibliotecas.js` — entra na casca: entrega aos roteiros as cópias de `../bibliotecas/`. É necessário porque os roteiros abrem num quadro que o service worker não atende.

`../bibliotecas/` (cerca de 2,4 MB em disco, 0,7 MB na transferência; guardadas na instalação do aplicativo): PDF.js 3.11.174 e jsQR 1.4.0 (Apache 2.0), JSZip 3.10.1 (MIT), ZXing library 0.21.3 e browser 0.1.5 (licenças na pasta). Trocar de versão exige arquivo com nome novo, em `sw.js`, `bibliotecas.js` e nos endereços usados pelos roteiros.

Total baixado: cerca de 6,5 MB, uma vez, no primeiro uso. O `sw.js` guarda estes arquivos à parte (`roteiros-leitor`), e as atualizações do aplicativo não os baixam de novo.
Trocar qualquer arquivo exige pasta nova (`2/`, `3/`…) e o caminho correspondente em `ponte.js` e na casca.
