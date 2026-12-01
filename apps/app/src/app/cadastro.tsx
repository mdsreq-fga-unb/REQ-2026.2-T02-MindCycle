import { router } from 'expo-router';
import { useRef, useState, type ComponentRef } from 'react';
import { AccessibilityInfo, type TextInput } from 'react-native';
import { cadastroSchema, SENHA_MINIMO } from '@mindcycle/shared';

import { mensagemDeErro } from '@/api/mensagem-de-erro';
import { RequisitoSenha } from '@/features/conta/requisito-senha';
import { useSessao } from '@/sessao/sessao';
import { textos } from '@/textos';
import { Aviso, Botao, Campo, Tela, Texto, Titulo } from '@/ui/componentes';

const t = textos.cadastro;

// HU25. O app confere o e-mail e o tamanho da senha antes de enviar: o erro fica
// colado no campo, em vez de um aviso genérico no rodapé. A API confere de novo.
export default function Cadastro() {
  const { cadastrar } = useSessao();
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erroEmail, setErroEmail] = useState<string>();
  const [erroSenha, setErroSenha] = useState<string>();
  const [erro, setErro] = useState<string>();
  const [enviando, setEnviando] = useState(false);
  const campoEmail = useRef<ComponentRef<typeof TextInput>>(null);
  const campoSenha = useRef<ComponentRef<typeof TextInput>>(null);

  // Mostra os erros dos campos, leva o foco ao primeiro e o anuncia.
  function conferir(): boolean {
    const emailInvalido = !cadastroSchema.shape.email.safeParse(email).success;
    const faltam = SENHA_MINIMO - senha.length;
    const novoErroEmail = emailInvalido ? t.erros.emailInvalido : undefined;
    const novoErroSenha = faltam > 0 ? t.erros.senhaCurta(faltam) : undefined;
    setErroEmail(novoErroEmail);
    setErroSenha(novoErroSenha);
    const primeiro = novoErroEmail ?? novoErroSenha;
    if (!primeiro) {
      return true;
    }
    (novoErroEmail ? campoEmail : campoSenha).current?.focus();
    AccessibilityInfo.announceForAccessibility(primeiro);
    return false;
  }

  async function enviar() {
    setErro(undefined);
    if (!conferir()) {
      return;
    }
    setEnviando(true);
    try {
      await cadastrar({ email, senha });
    } catch (e) {
      setErro(mensagemDeErro(e));
      setEnviando(false);
    }
  }

  return (
    <Tela fundo="ceu">
      <Titulo>{t.titulo}</Titulo>
      <Texto suave>{t.subtitulo}</Texto>
      <Campo
        ref={campoEmail}
        rotulo={t.email}
        value={email}
        onChangeText={(valor) => {
          setEmail(valor);
          setErroEmail(undefined);
        }}
        erro={erroEmail}
        autoCapitalize="none"
        autoComplete="email"
        keyboardType="email-address"
        inputMode="email"
      />
      <Campo
        ref={campoSenha}
        rotulo={t.senha}
        value={senha}
        onChangeText={(valor) => {
          setSenha(valor);
          setErroSenha(undefined);
        }}
        erro={erroSenha}
        ajuda={<RequisitoSenha senha={senha} />}
        secureTextEntry
        autoComplete="new-password"
        onSubmitEditing={enviar}
      />
      <Aviso>{erro}</Aviso>
      <Botao titulo={t.botao} onPress={enviar} carregando={enviando} />
      <Botao
        titulo={t.irParaEntrar}
        variante="link"
        onPress={() => router.replace('/entrar')}
      />
    </Tela>
  );
}
