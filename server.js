import 'dotenv/config';
import express from 'express';
import axios from 'axios';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

const app = express();
app.use(express.json());
app.use(cors());
app.use(helmet());
app.use(morgan('tiny'));

const {
  PORT = 8080,
  API_KEY,
  IG_USER_ID,
  IG_LONG_LIVED_TOKEN,
  FB_GRAPH_VERSION = 'v21.0',
  FB_GRAPH_BASE = 'https://graph.facebook.com'
} = process.env;

if (!API_KEY || !IG_USER_ID || !IG_LONG_LIVED_TOKEN) {
  console.error('Faltam variáveis de ambiente no .env');
  process.exit(1);
}

function checkKey(req, res, next) {
  if (req.headers['x-api-key'] !== API_KEY) return res.status(401).json({ error: 'unauthorized' });
  next();
}

async function igGet(path, params = {}) {
  const url = `${FB_GRAPH_BASE}/${FB_GRAPH_VERSION}/${path}`;
  const res = await axios.get(url, { params: { ...params, access_token: IG_LONG_LIVED_TOKEN } });
  return res.data;
}

app.get('/', (_, res) => res.send('✅ Proxy do Instagram ativo!'));

app.get('/profiles/:handle', checkKey, async (req, res) => {
  try {
    const { handle } = req.params;
    const fields = 'biography,followers_count,follows_count,media_count,username,name,website';
    const data = await igGet(`${IG_USER_ID}`, {
      fields: `business_discovery.username(${handle}){${fields}}`
    });
    res.json(data.business_discovery);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.listen(PORT, () => console.log(`Servidor rodando na porta ${PORT}`));
