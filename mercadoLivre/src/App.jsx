
import { useState, useEffect } from "react";
import { Search, ShoppingCart, Heart, User, MapPin, Menu } from "lucide-react";
import "./app.css";

function App() {
    const [produtos, setProdutos] = useState([]);
    const [busca, setBusca] = useState("");
    const [cep, setCep] = useState(localStorage.getItem("cep") || "");
    const [categoria, setCategoria] = useState("Todas");
    const [carrinho, setCarrinho] = useState([]);
    const [favoritos, setFavoritos] = useState([]);
    const [pagina, setPagina] = useState("inicio");
    const [selecionado, setSelecionado] = useState(null);
    const [erro, setErro] = useState("");
    const [mensagem, setMensagem] = useState("");

    const [nome, setNome] = useState("");
    const [email, setEmail] = useState("");
    const [senha, setSenha] = useState("");
    const [usuario, setUsuario] = useState(null);
    const [token, setToken] = useState("");
    const [pedidos, setPedidos] = useState([]);
    const [pagamento, setPagamento] = useState("Pix");
    const [enviando, setEnviando] = useState(false);

    const categorias = [
        "Todas",
        "Eletrônicos",
        "Informática",
        "Games",
        "Moda",
        "Supermercado",
        "Veículos",
        "Eletrodomésticos",
        "Esportes",
        "Casa"
    ];

    useEffect(() => {
        fetch("/api/produtos")
            .then(res => {
                if (!res.ok) {
                    throw new Error("Erro na API");
                }
                return res.json();
            })
            .then(dados => {
                setProdutos(dados);
                setErro("");
            })
            .catch(() => {
                setErro("Não foi possível conectar ao servidor");
            });
    }, []);

    useEffect(() => {
        if (usuario) {
            try {
                localStorage.setItem(
                    "carrinho_" + usuario.email,
                    JSON.stringify(carrinho)
                );

                localStorage.setItem(
                    "favoritos_" + usuario.email,
                    JSON.stringify(favoritos)
                );
            } catch (erro) {
                console.log("Erro ao salvar listas", erro);
            }
        }
    }, [usuario, carrinho, favoritos]);

    function recuperarLista(chave) {
        try {
            const lista = JSON.parse(localStorage.getItem(chave));

            if (Array.isArray(lista)) {
                return lista;
            }

            return [];
        } catch (erro) {
            return [];
        }
    }

    function informarCep() {
        const valor = window.prompt("Informe seu CEP:", cep);

        if (valor === null) {
            return;
        }

        const numero = valor.trim().replace("-", "");

        if (!/^[0-9]{8}$/.test(numero)) {
            alert("Informe um CEP válido com 8 números.");
            return;
        }

        const cepFormatado =
            numero.slice(0, 5) + "-" + numero.slice(5);

        setCep(cepFormatado);
        localStorage.setItem("cep", cepFormatado);
    }

    function dinheiro(valor) {
        return Number(valor).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL"
        });
    }

    function fotoProduto(produto) {
        return produto.foto || produto.imagem || "";
    }

    function normalizar(texto) {
        return texto
            .toLowerCase()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .trim();
    }

    function adicionarCarrinho(produto) {
        setCarrinho(lista => [...lista, produto]);
    }

    function removerCarrinho(index) {
        setCarrinho(lista =>
            lista.filter((item, i) => i !== index)
        );
    }

    function removerProduto(id) {
        setCarrinho(lista =>
            lista.filter(item => item.id !== id)
        );
    }

    function adicionarFavorito(produto) {
        setFavoritos(lista => {
            if (lista.some(item => item.id === produto.id)) {
                return lista.filter(item => item.id !== produto.id);
            } else {
                return [...lista, produto];
            }
        });
    }

    function abrirProduto(produto) {
        setSelecionado(produto);
        setPagina("produto");
    }

    function voltarInicio() {
        setPagina("inicio");
        setCategoria("Todas");
        setBusca("");
        setMensagem("");
    }

    function abrirConta() {
        setMensagem("");

        if (usuario) {
            setPagina("conta");
        } else {
            setPagina("login");
        }
    }

    async function cadastrar(e) {
        e.preventDefault();
        setMensagem("");

        try {
            const resposta = await fetch("/api/cadastro", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    nome,
                    email,
                    senha
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                setMensagem(dados.mensagem);
                return;
            }

            setSenha("");
            setMensagem("Conta criada com sucesso. Faça login.");
            setPagina("login");

        } catch (erro) {
            setMensagem("Erro ao cadastrar");
        }
    }

    async function entrar(e) {
        e.preventDefault();
        setMensagem("");

        try {
            const resposta = await fetch("/api/login", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    email,
                    senha
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                setMensagem(dados.mensagem);
                return;
            }

            const emailUsuario = dados.email.toLowerCase().trim();

            const carrinhoSalvo = recuperarLista(
                "carrinho_" + emailUsuario
            );

            const favoritosSalvos = recuperarLista(
                "favoritos_" + emailUsuario
            );

            setCarrinho(lista => [
                ...carrinhoSalvo,
                ...lista
            ]);

            setFavoritos(lista => {
                const novaLista = [
                    ...favoritosSalvos,
                    ...lista
                ];

                return novaLista.filter((produto, index) =>
                    novaLista.findIndex(item =>
                        item.id === produto.id
                    ) === index
                );
            });

            setToken(dados.token);

            setUsuario({
                nome: dados.nome,
                email: emailUsuario
            });

            setSenha("");
            setMensagem("");
            setPagina("conta");

        } catch (erro) {
            setMensagem("Erro ao realizar login");
        }
    }

    async function sair() {
        try {
            await fetch("/api/logout", {
                method: "POST",
                headers: {
                    Authorization: token
                }
            });
        } catch (erro) {
            console.log(erro);
        }

        setUsuario(null);
        setToken("");
        setPedidos([]);
        setCarrinho([]);
        setFavoritos([]);
        setEmail("");
        setSenha("");
        voltarInicio();
    }

    async function finalizarCompra() {
        if (!usuario) {
            setMensagem("Faça login para finalizar sua compra");
            setPagina("login");
            return;
        }

        if (carrinho.length === 0 || enviando) {
            return;
        }

        setEnviando(true);
        setMensagem("");

        try {
            const resposta = await fetch("/api/pedidos", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: token
                },
                body: JSON.stringify({
                    produtos: carrinho.map(produto => produto.id),
                    pagamento: pagamento
                })
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                setMensagem(dados.mensagem);
                return;
            }

            setCarrinho([]);
            setPagina("confirmacao");

        } catch (erro) {
            setMensagem("Erro ao finalizar pedido");
        } finally {
            setEnviando(false);
        }
    }

    async function buscarPedidos() {
        setMensagem("");

        try {
            const resposta = await fetch("/api/pedidos", {
                headers: {
                    Authorization: token
                }
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                setMensagem(dados.mensagem);
                return;
            }

            setPedidos(dados);
            setPagina("pedidos");

        } catch (erro) {
            setMensagem("Erro ao buscar pedidos");
        }
    }

    async function cancelarPedido(id) {
        const confirmar = window.confirm(
            "Deseja cancelar este pedido?"
        );

        if (!confirmar) {
            return;
        }

        try {
            const resposta = await fetch("/api/pedidos/" + id, {
                method: "DELETE",
                headers: {
                    Authorization: token
                }
            });

            const dados = await resposta.json();

            if (!resposta.ok) {
                setMensagem(dados.mensagem);
                return;
            }

            await buscarPedidos();

        } catch (erro) {
            setMensagem("Erro ao cancelar pedido");
        }
    }

    const total = carrinho.reduce(
        (soma, item) => soma + Number(item.preco), 0
    );

    const filtrados = produtos.filter(produto =>
        normalizar(produto.nome).includes(normalizar(busca)) &&
        (busca.trim() !== "" ||
            categoria === "Todas" ||
            produto.categoria === categoria)
    );

    function mostrarProduto(produto, index) {
        return (
            <div className="produto" key={produto._id || produto.id || index}>
                <button
                    className="favorito"
                    onClick={() => adicionarFavorito(produto)}
                >
                    <Heart
                        fill={
                            favoritos.some(item => item.id === produto.id)
                                ? "#3483fa"
                                : "none"
                        }
                    />
                </button>

                <div onClick={() => abrirProduto(produto)}>
                    <img
                        src={fotoProduto(produto)}
                        alt={produto.nome}
                    />

                    <h3>{produto.nome}</h3>
                    <h2>{dinheiro(produto.preco)}</h2>
                    <p className="frete">Frete grátis</p>
                </div>

                <button
                    className="botao-azul"
                    onClick={() => adicionarCarrinho(produto)}
                >
                    Adicionar ao carrinho
                </button>
            </div>
        );
    }

    return (
        <div>
            <header className="cabecalho">
                <div className="cabecalho-principal">
                    <img
                        src="/imagens/logo.png"
                        alt="Mercado Livre"
                        className="logo"
                        onClick={voltarInicio}
                    />

                    <div className="pesquisa">
                        <input
                            placeholder="Buscar produtos, marcas e muito mais..."
                            value={busca}
                            onChange={e => {
                                setBusca(e.target.value);
                                setCategoria("Todas");
                                setPagina("inicio");
                            }}
                        />
                        <Search />
                    </div>

                    <button onClick={() => setPagina("favoritos")}>
                        <Heart />
                    </button>

                    <button onClick={() => setPagina("carrinho")}>
                        <ShoppingCart />
                        {carrinho.length}
                    </button>
                </div>

                <nav className="navegacao">
                    <button onClick={informarCep}>
                        <MapPin size={18} />
                        {cep ? "CEP: " + cep : "Informe seu CEP"}
                    </button>

                    <button onClick={voltarInicio}>
                        <Menu size={18} /> Categorias
                    </button>

                    <button onClick={voltarInicio}>
                        Ofertas
                    </button>

                    <button onClick={() => {
                        setBusca("");
                        setCategoria("Supermercado");
                        setPagina("inicio");
                    }}>
                        Supermercado
                    </button>

                    <button onClick={() => {
                        setBusca("");
                        setCategoria("Moda");
                        setPagina("inicio");
                    }}>
                        Moda
                    </button>

                    <button onClick={abrirConta}>
                        <User size={18} />
                        {usuario ? usuario.nome : "Minha conta"}
                    </button>
                </nav>
            </header>

            <main>
                {pagina === "inicio" && (
                    <>
                        <section className="banner">
                            <h1>OFERTAS IMPERDÍVEIS</h1>

                            <p>
                                Os melhores produtos com os melhores preços
                            </p>

                            <button onClick={voltarInicio}>
                                Confira as ofertas
                            </button>
                        </section>

                        <section className="categorias">
                            {categorias.map(item => (
                                <button
                                    key={item}
                                    onClick={() => {
                                        setBusca("");
                                        setCategoria(item);
                                    }}
                                >
                                    {item}
                                </button>
                            ))}
                        </section>

                        <h2>Produtos em destaque</h2>

                        {erro && <p>{erro}</p>}

                        {filtrados.length === 0 && !erro && (
                            <p>Nenhum produto encontrado.</p>
                        )}

                        <div className="produtos">
                            {filtrados.map(mostrarProduto)}
                        </div>
                    </>
                )}

                {pagina === "produto" && selecionado && (
                    <section className="detalhes">
                        <img
                            src={fotoProduto(selecionado)}
                            alt={selecionado.nome}
                        />

                        <div>
                            <p>Novo | Disponível</p>

                            <h1>{selecionado.nome}</h1>

                            <h2>{dinheiro(selecionado.preco)}</h2>

                            <p>
                                {selecionado.descricao || selecionado.nome}
                            </p>

                            <p className="frete">Frete grátis</p>

                            <button
                                className="botao-azul"
                                onClick={() => {
                                    adicionarCarrinho(selecionado);
                                    setPagina("carrinho");
                                }}
                            >
                                Comprar agora
                            </button>

                            <button
                                className="botao-azul"
                                onClick={() => adicionarCarrinho(selecionado)}
                            >
                                Adicionar ao carrinho
                            </button>

                            <button
                                className="botao-azul"
                                onClick={() => adicionarFavorito(selecionado)}
                            >
                                {favoritos.some(item => item.id === selecionado.id)
                                    ? "Remover dos favoritos"
                                    : "Adicionar aos favoritos"}
                            </button>
                        </div>
                    </section>
                )}

                {pagina === "favoritos" && (
                    <section>
                        <h2>Meus favoritos</h2>

                        {favoritos.length === 0 && (
                            <p>Você ainda não possui favoritos.</p>
                        )}

                        <div className="produtos">
                            {favoritos.map(mostrarProduto)}
                        </div>
                    </section>
                )}

                {pagina === "carrinho" && (
                    <section className="painel">
                        <h2>Meu carrinho</h2>

                        {carrinho.length === 0 && (
                            <p>Seu carrinho está vazio.</p>
                        )}

                        {carrinho.filter((produto, index) =>
                            carrinho.findIndex(item =>
                                item.id === produto.id
                            ) === index
                        ).map(produto => (
                            <div className="item-carrinho" key={produto.id}>
                                <img
                                    src={fotoProduto(produto)}
                                    alt={produto.nome}
                                />

                                <h3>{produto.nome}</h3>

                                <p>{dinheiro(produto.preco)}</p>

                                <button onClick={() =>
                                    removerCarrinho(
                                        carrinho.findIndex(item =>
                                            item.id === produto.id
                                        )
                                    )
                                }>
                                    −
                                </button>

                                <span>
                                    {carrinho.filter(item =>
                                        item.id === produto.id
                                    ).length}
                                </span>

                                <button onClick={() =>
                                    adicionarCarrinho(produto)
                                }>
                                    +
                                </button>

                                <button onClick={() =>
                                    removerProduto(produto.id)
                                }>
                                    Remover
                                </button>
                            </div>
                        ))}

                        <h2>Total: {dinheiro(total)}</h2>

                        {carrinho.length > 0 && (
                            <button
                                className="botao-azul"
                                onClick={() => {
                                    setMensagem("");
                                    setPagina("checkout");
                                }}
                            >
                                Continuar compra
                            </button>
                        )}
                    </section>
                )}

                {pagina === "checkout" && (
                    <section className="painel">
                        <h2>Resumo da compra</h2>

                        <p>Produtos: {carrinho.length}</p>
                        <p className="frete">Frete grátis</p>

                        {carrinho.map((produto, index) => (
                            <p key={index}>
                                {produto.nome} - {dinheiro(produto.preco)}
                            </p>
                        ))}

                        <h2>Total: {dinheiro(total)}</h2>

                        <h3>Forma de pagamento</h3>

                        <select
                            value={pagamento}
                            onChange={e => setPagamento(e.target.value)}
                        >
                            <option value="Pix">Pix</option>
                            <option value="Cartão">Cartão</option>
                            <option value="Boleto">Boleto</option>
                        </select>

                        <p>
                            Compra demonstrativa. Nenhum pagamento real
                            será realizado.
                        </p>

                        {mensagem && <p>{mensagem}</p>}

                        <button
                            className="botao-azul"
                            onClick={finalizarCompra}
                            disabled={enviando || carrinho.length === 0}
                        >
                            {enviando ? "Aguarde..." : "Confirmar compra"}
                        </button>

                        <button
                            className="botao-azul"
                            onClick={() => setPagina("carrinho")}
                        >
                            Voltar ao carrinho
                        </button>
                    </section>
                )}

                {pagina === "login" && (
                    <section className="painel">
                        <h2>Entre na sua conta</h2>

                        <p>Utilize uma conta de demonstração.</p>

                        <form onSubmit={entrar}>
                            <label>E-mail</label>

                            <input
                                type="email"
                                placeholder="E-mail de teste"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />

                            <label>Senha</label>

                            <input
                                type="password"
                                placeholder="Senha de teste"
                                value={senha}
                                onChange={e => setSenha(e.target.value)}
                                required
                            />

                            {mensagem && <p>{mensagem}</p>}

                            <button className="botao-azul" type="submit">
                                Entrar
                            </button>
                        </form>

                        <button
                            className="botao-azul"
                            onClick={() => {
                                setMensagem("");
                                setSenha("");
                                setPagina("cadastro");
                            }}
                        >
                            Criar conta
                        </button>
                    </section>
                )}

                {pagina === "cadastro" && (
                    <section className="painel">
                        <h2>Crie sua conta</h2>

                        <p>Cadastro acadêmico com dados fictícios.</p>

                        <form onSubmit={cadastrar}>
                            <label>Nome</label>

                            <input
                                type="text"
                                placeholder="Seu nome"
                                value={nome}
                                onChange={e => setNome(e.target.value)}
                                required
                            />

                            <label>E-mail</label>

                            <input
                                type="email"
                                placeholder="E-mail de teste"
                                value={email}
                                onChange={e => setEmail(e.target.value)}
                                required
                            />

                            <label>Senha</label>

                            <input
                                type="password"
                                placeholder="Mínimo de 6 caracteres"
                                value={senha}
                                onChange={e => setSenha(e.target.value)}
                                minLength={6}
                                required
                            />

                            {mensagem && <p>{mensagem}</p>}

                            <button className="botao-azul" type="submit">
                                Criar conta
                            </button>
                        </form>

                        <button
                            className="botao-azul"
                            onClick={() => {
                                setMensagem("");
                                setSenha("");
                                setPagina("login");
                            }}
                        >
                            Já tenho uma conta
                        </button>
                    </section>
                )}

                {pagina === "conta" && usuario && (
                    <section className="painel">
                        <h2>Minha conta</h2>

                        <User size={48} />

                        <h3>{usuario.nome}</h3>

                        <p>{usuario.email}</p>

                        {mensagem && <p>{mensagem}</p>}

                        <button
                            className="botao-azul"
                            onClick={buscarPedidos}
                        >
                            Minhas compras
                        </button>

                        <button
                            className="botao-azul"
                            onClick={() => setPagina("favoritos")}
                        >
                            Meus favoritos
                        </button>

                        <button
                            className="botao-azul"
                            onClick={() => setPagina("carrinho")}
                        >
                            Meu carrinho
                        </button>

                        <button
                            className="botao-azul"
                            onClick={sair}
                        >
                            Sair da conta
                        </button>
                    </section>
                )}

                {pagina === "confirmacao" && (
                    <section className="painel">
                        <h1>Pedido realizado com sucesso!</h1>

                        <p>Seu pedido foi registrado no banco de dados.</p>

                        <p>Obrigado pela sua compra demonstrativa.</p>

                        {mensagem && <p>{mensagem}</p>}

                        <button
                            className="botao-azul"
                            onClick={buscarPedidos}
                        >
                            Ver minhas compras
                        </button>

                        <button
                            className="botao-azul"
                            onClick={voltarInicio}
                        >
                            Continuar comprando
                        </button>
                    </section>
                )}

                {pagina === "pedidos" && (
                    <section className="painel">
                        <h2>Minhas compras</h2>

                        {mensagem && <p>{mensagem}</p>}

                        {pedidos.length === 0 && (
                            <p>Você ainda não realizou compras.</p>
                        )}

                        {pedidos.map(pedido => (
                            <div className="pedido" key={pedido._id}>
                                <h3>Pedido</h3>

                                <p>
                                    Data: {new Date(pedido.data).toLocaleDateString("pt-BR")}
                                </p>

                                <p>Status: {pedido.status}</p>

                                {pedido.produtos.map((produto, index) => (
                                    <div className="item-carrinho" key={index}>
                                        <img
                                            src={fotoProduto(produto)}
                                            alt={produto.nome}
                                        />

                                        <h3>{produto.nome}</h3>

                                        <p>{dinheiro(produto.preco)}</p>
                                    </div>
                                ))}

                                <p>Pagamento: {pedido.pagamento}</p>

                                <h3>Total: {dinheiro(pedido.total)}</h3>

                                {pedido.status !== "Cancelado" && (
                                    <button
                                        className="botao-azul"
                                        onClick={() => cancelarPedido(pedido._id)}
                                    >
                                        Cancelar pedido
                                    </button>
                                )}

                                <hr />
                            </div>
                        ))}

                        <button
                            className="botao-azul"
                            onClick={abrirConta}
                        >
                            Voltar para minha conta
                        </button>
                    </section>
                )}
            </main>

            <footer>
                <p>Mercado Livre - Projeto acadêmico Ctrl Play</p>
                <p>Site demonstrativo, sem vendas reais.</p>
            </footer>
        </div>
    );
}

export default App;
