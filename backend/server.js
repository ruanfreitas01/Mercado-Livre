const express = require("express")
const mongoose = require("mongoose")
const crypto = require("crypto")

const app = express()

app.use(express.json())

let produtos = [
  { id: 1, nome: "Tênis branco", preco: 199, categoria: "Moda", foto: "/imagens/produto1.jpg" },

  { id: 2, nome: "Tênis esportivo preto", preco: 299, categoria: "Moda", foto: "/imagens/produto2.jpg" },

  { id: 3, nome: "Tênis Adidas branco", preco: 249, categoria: "Moda", foto: "/imagens/produto3.jpg" },

  { id: 4, nome: "Tênis Adidas preto", preco: 249, categoria: "Moda", foto: "/imagens/produto4.jpg" },

  { id: 5, nome: "Tênis Adidas casual", preco: 279, categoria: "Moda", foto: "/imagens/produto5.jpg" },

  { id: 6, nome: "Kit de raquetes", preco: 129, categoria: "Esportes", foto: "/imagens/produto6.jpg" },

  { id: 7, nome: "Bola Penalty", preco: 89, categoria: "Esportes", foto: "/imagens/produto7.jpg" },

  { id: 8, nome: "Bola Nike", preco: 119, categoria: "Esportes", foto: "/imagens/produto8.jpg" },

  { id: 9, nome: "Bola Total 90", preco: 149, categoria: "Esportes", foto: "/imagens/produto9.jpg" },

  { id: 10, nome: "Camiseta branca", preco: 49, categoria: "Moda", foto: "/imagens/produto10.jpg" },

  { id: 11, nome: "Camiseta preta", preco: 49, categoria: "Moda", foto: "/imagens/produto11.webp" },

  { id: 12, nome: "PlayStation 5", preco: 3499, categoria: "Games", foto: "/imagens/produto12.webp" },

  { id: 13, nome: "Placa de vídeo", preco: 1899, categoria: "Informática", foto: "/imagens/produto13.webp" },

  { id: 14, nome: "Controle para videogame", preco: 299, categoria: "Games", foto: "/imagens/produto14.jpg" },

  { id: 15, nome: "Smart TV OLED", preco: 3999, categoria: "Eletrônicos", foto: "/imagens/produto15.jpg" },

  { id: 16, nome: "Teclado gamer", preco: 149, categoria: "Informática", foto: "/imagens/produto16.jpg" },

  { id: 17, nome: "Detergente Ypê", preco: 3.99, categoria: "Supermercado", foto: "/imagens/produto17.png" },

  { id: 18, nome: "Papel higiênico Personal", preco: 39.90, categoria: "Supermercado", foto: "/imagens/produto18.png" },

  { id: 19, nome: "Geladeira Electrolux", preco: 3299, categoria: "Eletrodomésticos", foto: "/imagens/produto19.png" },

  { id: 20, nome: "Bentley Continental", preco: 1500000, categoria: "Veículos", foto: "/imagens/produto20.jpg" }
]

const produtoSchema = new mongoose.Schema({
  id: { type: Number, unique: true },
  nome: String,
  preco: Number,
  categoria: String,
  foto: String,
  descricao: String
})

const usuarioSchema = new mongoose.Schema({
  nome: String,
  email: { type: String, unique: true },
  senha: String,
  salt: String,
  favoritos: [Number],
  carrinho: [Number]
})

const pedidoSchema = new mongoose.Schema({
  usuario: String,
  produtos: Array,
  total: Number,
  pagamento: String,
  status: String,
  data: {
    type: Date,
    default: Date.now
  }
})

const Produto = mongoose.model("Produto", produtoSchema)
const Usuario = mongoose.model("Usuario", usuarioSchema)
const Pedido = mongoose.model("Pedido", pedidoSchema)

const sessoes = {}

function protegerSenha(senha, salt) {
  return crypto.scryptSync(senha, salt, 64).toString("hex")
}

function verificarLogin(req, res, next) {
  const token = req.headers.authorization

  if (!token || !sessoes[token]) {
    return res.status(401).json({
      mensagem: "Faça login primeiro"
    })
  }

  req.usuario = sessoes[token]
  next()
}

async function conectarBanco() {
  try {
    await mongoose.connect(
      "mongodb://127.0.0.1:27017/mercadolivre"
    )

    console.log("MongoDB conectado")

    for (let produto of produtos) {
      await Produto.updateOne(
        { id: produto.id },
        { $set: produto },
        { upsert: true }
      )
    }

    console.log("Produtos cadastrados no banco")

    app.listen(3000, "127.0.0.1", () => {
      console.log("Servidor ligado na porta 3000")
    })

  } catch (erro) {
    console.log("Erro na conexão:", erro)
    process.exit(1)
  }
}

app.get("/", (req, res) => {
  res.send("API Mercado Livre funcionando")
})

app.get("/api/produtos", async (req, res) => {
  try {
    let resultado = await Produto.find()

    if (req.query.busca) {
      resultado = resultado.filter(produto =>
        produto.nome.toLowerCase().includes(
          String(req.query.busca).toLowerCase()
        )
      )
    }

    if (req.query.categoria && req.query.categoria !== "Todas") {
      resultado = resultado.filter(produto =>
        produto.categoria === req.query.categoria
      )
    }

    res.status(200).json(resultado)

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao buscar produtos"
    })
  }
})

app.get("/api/produtos/:id", async (req, res) => {
  try {
    const produto = await Produto.findOne({
      id: Number(req.params.id)
    })

    if (!produto) {
      return res.status(404).json({
        mensagem: "Produto não encontrado"
      })
    }

    res.status(200).json(produto)

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao buscar produto"
    })
  }
})

app.post("/api/cadastro", async (req, res) => {
  try {
    let { nome, email, senha } = req.body

    if (
      typeof nome !== "string" ||
      typeof email !== "string" ||
      typeof senha !== "string" ||
      !nome.trim() ||
      !email.includes("@") ||
      senha.length < 6
    ) {
      return res.status(400).json({
        mensagem: "Preencha os dados corretamente"
      })
    }

    email = email.trim().toLowerCase()

    const existente = await Usuario.findOne({ email })

    if (existente) {
      return res.status(400).json({
        mensagem: "E-mail já cadastrado"
      })
    }

    const salt = crypto.randomBytes(16).toString("hex")

    const usuario = new Usuario({
      nome: nome.trim(),
      email,
      senha: protegerSenha(senha, salt),
      salt
    })

    await usuario.save()

    res.status(201).json({
      mensagem: "Conta criada com sucesso",
      nome: usuario.nome,
      email: usuario.email
    })

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao criar conta"
    })
  }
})

app.post("/api/login", async (req, res) => {
  try {
    let { email, senha } = req.body

    if (typeof email !== "string" || typeof senha !== "string") {
      return res.status(400).json({
        mensagem: "Informe o e-mail e a senha"
      })
    }

    email = email.trim().toLowerCase()

    const usuario = await Usuario.findOne({ email })

    if (!usuario || usuario.senha !== protegerSenha(senha, usuario.salt)) {
      return res.status(401).json({
        mensagem: "E-mail ou senha incorretos"
      })
    }

    const token = crypto.randomBytes(32).toString("hex")

    sessoes[token] = usuario._id.toString()

    res.status(200).json({
      mensagem: "Login realizado",
      token,
      nome: usuario.nome,
      email: usuario.email
    })

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao realizar login"
    })
  }
})

app.post("/api/logout", verificarLogin, (req, res) => {
  delete sessoes[req.headers.authorization]

  res.status(200).json({
    mensagem: "Conta desconectada"
  })
})

app.get("/api/pedidos", verificarLogin, async (req, res) => {
  try {
    const pedidos = await Pedido.find({
      usuario: req.usuario
    })

    res.status(200).json(pedidos)

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao buscar pedidos"
    })
  }
})

app.post("/api/pedidos", verificarLogin, async (req, res) => {
  try {
    let ids = req.body.produtos

    if (!Array.isArray(ids)) {
      ids = [req.body.produtoId]
    }

    if (ids.length === 0) {
      return res.status(400).json({
        mensagem: "Carrinho vazio"
      })
    }

    let itens = []
    let total = 0

    for (let id of ids) {
      const produto = await Produto.findOne({
        id: Number(id)
      })

      if (!produto) {
        return res.status(404).json({
          mensagem: "Produto não encontrado"
        })
      }

      itens.push({
        id: produto.id,
        nome: produto.nome,
        preco: produto.preco,
        foto: produto.foto
      })

      total += produto.preco
    }

    const pedido = new Pedido({
      usuario: req.usuario,
      produtos: itens,
      total: Number(total.toFixed(2)),
      pagamento: req.body.pagamento || "Demonstrativo",
      status: "Recebido"
    })

    await pedido.save()

    res.status(201).json(pedido)

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao criar pedido"
    })
  }
})

app.get("/api/pedidos/:id", verificarLogin, async (req, res) => {
  try {
    const pedido = await Pedido.findOne({
      _id: req.params.id,
      usuario: req.usuario
    })

    if (!pedido) {
      return res.status(404).json({
        mensagem: "Pedido não encontrado"
      })
    }

    res.status(200).json(pedido)

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao buscar pedido"
    })
  }
})

app.delete("/api/pedidos/:id", verificarLogin, async (req, res) => {
  try {
    const pedido = await Pedido.findOneAndUpdate(
      {
        _id: req.params.id,
        usuario: req.usuario
      },
      { status: "Cancelado" },
      { new: true }
    )

    if (!pedido) {
      return res.status(404).json({
        mensagem: "Pedido não encontrado"
      })
    }

    res.status(200).json({
      mensagem: "Pedido cancelado"
    })

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao cancelar pedido"
    })
  }
})
app.get("/api/listas", verificarLogin, async (req, res) => {
  try {
    const usuario = await Usuario.findById(req.usuario)

    res.json({
      favoritos: usuario.favoritos || [],
      carrinho: usuario.carrinho || []
    })

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao buscar listas"
    })
  }
})

app.put("/api/listas", verificarLogin, async (req, res) => {
  try {
    const { favoritos, carrinho } = req.body

    if (!Array.isArray(favoritos) || !Array.isArray(carrinho)) {
      return res.status(400).json({
        mensagem: "Listas inválidas"
      })
    }

    const ids = [...favoritos, ...carrinho]

    if (ids.some(id => !produtos.some(p => p.id === id))) {
      return res.status(400).json({
        mensagem: "Produto inválido"
      })
    }

    await Usuario.findByIdAndUpdate(req.usuario, {
      favoritos,
      carrinho
    })

    res.json({
      mensagem: "Listas salvas com sucesso"
    })

  } catch (erro) {
    res.status(500).json({
      mensagem: "Erro ao salvar listas"
    })
  }
})
conectarBanco()
