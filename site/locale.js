window.ptMessage = function(value) {
  const text=String(value||'');
  const pairs=[
    ['No local feed selected','Nenhum arquivo conectado'],
    ['Local feed checked','Arquivo verificado'],
    ['Feed unavailable','Arquivo indisponível'],
    ['Feed exceeds 5 MB','O arquivo excede 5 MB'],
    ['Feed league or format does not match','A liga ou o formato do arquivo não corresponde'],
    ['Official ladder returned HTTP','A ladder oficial retornou HTTP'],
    ['Official ladder unavailable','Ladder oficial indisponível'],
    ['Official ladder data unavailable','Dados da ladder oficial indisponíveis'],
    ['A collection is already running.','Uma coleta já está em andamento.'],
    ['Please wait one minute between checks.','Aguarde um minuto entre as verificações.'],
    ['Wait for the current check to finish.','Aguarde a verificação atual terminar.'],
    ['Cannot change league during a check.','Aguarde a verificação antes de trocar de liga.'],
    ['History imported.','Histórico importado.'],
    ['This file is not valid history for this league.','Este arquivo não é um histórico válido desta liga.'],
    ['Please wait','Aguarde'],
    ['Enter a character, account and valid non-negative DPS.','Informe personagem, conta e um DPS válido.'],
    ['Provide a valid observation time.','Informe uma data de observação válida.'],
    ['Use a valid poe.ninja build or profile link.','Use um link válido de build ou perfil do poe.ninja.'],
    ['Invalid poe.ninja link.','Link do poe.ninja inválido.'],
    ['Could not save build history','Não foi possível salvar o histórico de builds'],
    ['Saved history could not be read. A backup was retained when possible.','Não foi possível ler o histórico. Uma cópia de segurança foi mantida quando possível.'],
    ['Manual entry','Registro manual'],['Local feed','Arquivo local'],
    ['The action failed.','A ação falhou.'],['Could not save observation.','Não foi possível salvar a observação.']
  ];
  const translated=pairs.reduce((s,[a,b])=>s.replace(a,b),text);
  return window.t(translated);
};
