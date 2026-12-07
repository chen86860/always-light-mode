export type { Reason } from '@/lib/feedback';
import type { Reason } from '@/lib/feedback';

export interface UninstallCopy {
  back: string;
  eyebrow: string;
  emailNote: string;
  reasonError: string;
  emailHelp: string;
  title: string;
  intro: string;
  reasonLabel: string;
  reasons: Record<Reason, string>;
  hints: Partial<Record<Reason, string>>;
  siteLabel: string;
  sitePlaceholder: string;
  detailsLabel: string;
  submit: string;
  sending: string;
  sent: string;
  sendError: string;
  captchaError: string;
  emailLabel: string;
  emailHint: string;
  emailError: string;
  /** /feedback 页（插件 popup 打开）的标题区；卸载页用 eyebrow/title/intro */
  pageEyebrow: string;
  pageTitle: string;
  pageReasonLabel: string;
  pageIntro: string;
  reinstall: string;
}

/** 与插件 public/_locales 保持同样的 10 种语言 */
const COPY: Record<string, UninstallCopy> = {
  en: {
    back: "Back to home",
    eyebrow: "A little feedback goes a long way",
    emailNote: "Your message goes straight to the developer. Leave your email if you'd like a reply.",
    reasonError: "Choose a reason first.",
    emailHelp: "Prefer email? Write to",
    title: 'Sorry to see you go',
    intro: 'Tell us what did not work for you. A website, a detail, or an idea can help us make the next version better.',
    reasonLabel: 'Why did you remove it?',
    reasons: {
      broke: 'It broke a website',
      noEffect: "It didn't change a site I use",
      notNeeded: "I don't need it anymore",
      other: 'Something else',
    },
    hints: {
      broke: 'Tip for next time: click the toolbar icon and choose "Page looks broken?" to turn it off for just that site.',
      noEffect:
        "Some sites only have a dark design, with no light version to switch to. Tell us which one and we'll look into a fix.",
    },
    siteLabel: 'Which website? (optional)',
    sitePlaceholder: 'e.g. dashboard.stripe.com',
    detailsLabel: 'Anything else? (optional)',
    submit: "Send feedback",
    sent: "Thanks! Your feedback has been sent.",
    sending: "Sending…",
    sendError: "Couldn't send your feedback. Try again, or write to",
    captchaError: "Please complete the verification first.",
    emailLabel: "Your email (optional)",
    emailHint: "Only used to reply to you.",
    emailError: "Enter a valid email, or leave it empty.",
    pageEyebrow: "Help us get it right",
    pageTitle: "Report a problem",
    pageReasonLabel: "What's the problem?",
    pageIntro: "Tell us which site and what went wrong. Every report is read by the developer.",
    reinstall: 'Changed your mind? Reinstall',
  },
  zh: {
    back: "返回首页",
    eyebrow: "你的反馈，让它更好",
    emailNote: "反馈会直接发给开发者。想收到回复的话，可以留下邮箱。",
    reasonError: "请先选择一个原因。",
    emailHelp: "更习惯用邮件？可以写信到",
    title: '很遗憾看到你离开',
    intro: '告诉我们哪里不合适。一个网址、一处细节，或一个建议，都能帮助我们改进下个版本。',
    reasonLabel: '为什么卸载？',
    reasons: {
      broke: '它把某个网站弄坏了',
      noEffect: '在我常用的网站上没有效果',
      notNeeded: '我不再需要了',
      other: '其他原因',
    },
    hints: {
      broke: '下次可以点击工具栏图标，选择「页面显示异常？」，只对该网站关闭。',
      noEffect: '有些网站只有深色设计，没有可以切换的浅色版。告诉我们是哪个网站，我们会研究如何适配。',
    },
    siteLabel: '哪个网站？（可选）',
    sitePlaceholder: '例如 dashboard.stripe.com',
    detailsLabel: '还有什么想说的？（可选）',
    submit: "发送反馈",
    sent: "谢谢！反馈已发送。",
    sending: "正在发送…",
    sendError: "反馈发送失败，请重试，或写信到",
    captchaError: "请先完成上方的人机验证。",
    emailLabel: "你的邮箱（可选）",
    emailHint: "仅用于回复你。",
    emailError: "请输入有效的邮箱，或留空。",
    pageEyebrow: "帮我们做得更好",
    pageTitle: "报告问题",
    pageReasonLabel: "遇到了什么问题？",
    pageIntro: "告诉我们是哪个网站、出了什么问题。每一条反馈开发者都会看。",
    reinstall: '改变主意了？重新安装',
  },
  fr: {
    back: "Retour à l’accueil",
    eyebrow: "Votre avis nous aide à progresser",
    emailNote: "Votre message est envoyé directement au développeur. Laissez votre e-mail si vous souhaitez une réponse.",
    reasonError: "Choisissez d’abord une raison.",
    emailHelp: "Vous préférez l’e-mail ? Écrivez à",
    title: 'Désolé de vous voir partir',
    intro: "Dites-nous ce qui n'a pas fonctionné. Cela prend 10 secondes et nous aide à corriger le problème pour tous.",
    reasonLabel: "Pourquoi l'avez-vous supprimée ?",
    reasons: {
      broke: 'Elle a cassé un site web',
      noEffect: "Elle n'a rien changé sur un site que j'utilise",
      notNeeded: "Je n'en ai plus besoin",
      other: 'Autre chose',
    },
    hints: {
      broke:
        "Astuce : cliquez sur l'icône de la barre d'outils et choisissez « La page s'affiche mal ? » pour la désactiver uniquement sur ce site.",
      noEffect:
        "Certains sites n'ont qu'un design sombre, sans version claire. Dites-nous lequel et nous étudierons une solution.",
    },
    siteLabel: 'Quel site ? (facultatif)',
    sitePlaceholder: 'ex. dashboard.stripe.com',
    detailsLabel: 'Autre chose à ajouter ? (facultatif)',
    submit: "Envoyer",
    sent: "Merci ! Votre avis a été envoyé.",
    sending: "Envoi…",
    sendError: "Échec de l’envoi. Réessayez ou écrivez à",
    captchaError: "Veuillez d’abord terminer la vérification.",
    emailLabel: "Votre e-mail (facultatif)",
    emailHint: "Utilisé uniquement pour vous répondre.",
    emailError: "Saisissez un e-mail valide ou laissez le champ vide.",
    pageEyebrow: "Aidez-nous à bien faire",
    pageTitle: "Signaler un problème",
    pageReasonLabel: "Quel est le problème ?",
    pageIntro: "Dites-nous quel site et ce qui ne va pas. Chaque signalement est lu par le développeur.",
    reinstall: "Vous avez changé d'avis ? Réinstaller",
  },
  de: {
    back: "Zur Startseite",
    eyebrow: "Ihr Feedback hilft uns weiter",
    emailNote: "Ihre Nachricht geht direkt an den Entwickler. Hinterlassen Sie Ihre E-Mail, wenn Sie eine Antwort möchten.",
    reasonError: "Wählen Sie zuerst einen Grund.",
    emailHelp: "Lieber per E-Mail? Schreiben Sie an",
    title: 'Schade, dass Sie gehen',
    intro: 'Sagen Sie uns, was schiefgelaufen ist. Das dauert 10 Sekunden und hilft uns, es für alle zu beheben.',
    reasonLabel: 'Warum haben Sie sie entfernt?',
    reasons: {
      broke: 'Sie hat eine Website kaputt gemacht',
      noEffect: 'Sie hat bei einer Website nichts geändert',
      notNeeded: 'Ich brauche sie nicht mehr',
      other: 'Etwas anderes',
    },
    hints: {
      broke:
        'Tipp: Klicken Sie auf das Symbol in der Symbolleiste und wählen Sie „Seite sieht kaputt aus?“, um sie nur für diese Seite auszuschalten.',
      noEffect:
        'Manche Websites haben nur ein dunkles Design ohne helle Version. Nennen Sie uns die Seite, wir prüfen eine Lösung.',
    },
    siteLabel: 'Welche Website? (optional)',
    sitePlaceholder: 'z. B. dashboard.stripe.com',
    detailsLabel: 'Noch etwas? (optional)',
    submit: "Feedback senden",
    sent: "Danke! Ihr Feedback wurde gesendet.",
    sending: "Wird gesendet…",
    sendError: "Senden fehlgeschlagen. Versuchen Sie es erneut oder schreiben Sie an",
    captchaError: "Bitte schließen Sie zuerst die Überprüfung ab.",
    emailLabel: "Ihre E-Mail (optional)",
    emailHint: "Nur für eine Antwort an Sie.",
    emailError: "Geben Sie eine gültige E-Mail ein oder lassen Sie das Feld leer.",
    pageEyebrow: "Helfen Sie uns, es richtig zu machen",
    pageTitle: "Problem melden",
    pageReasonLabel: "Was ist das Problem?",
    pageIntro: "Sagen Sie uns, welche Website und was nicht stimmt. Jede Meldung wird vom Entwickler gelesen.",
    reinstall: 'Umentschieden? Neu installieren',
  },
  es: {
    back: "Volver al inicio",
    eyebrow: "Tu opinión nos ayuda a mejorar",
    emailNote: "Tu mensaje llega directamente al desarrollador. Deja tu correo si quieres una respuesta.",
    reasonError: "Elige primero un motivo.",
    emailHelp: "¿Prefieres el correo? Escribe a",
    title: 'Lamentamos que te vayas',
    intro: 'Cuéntanos qué falló. Son 10 segundos y nos ayuda a arreglarlo para todos.',
    reasonLabel: '¿Por qué la eliminaste?',
    reasons: {
      broke: 'Rompió un sitio web',
      noEffect: 'No cambió un sitio que uso',
      notNeeded: 'Ya no la necesito',
      other: 'Otro motivo',
    },
    hints: {
      broke:
        'Consejo: haz clic en el icono de la barra de herramientas y elige «¿La página se ve rota?» para desactivarla solo en ese sitio.',
      noEffect:
        'Algunos sitios solo tienen un diseño oscuro, sin versión clara. Dinos cuál y buscaremos una solución.',
    },
    siteLabel: '¿Qué sitio? (opcional)',
    sitePlaceholder: 'p. ej. dashboard.stripe.com',
    detailsLabel: '¿Algo más? (opcional)',
    submit: "Enviar comentarios",
    sent: "¡Gracias! Tus comentarios se han enviado.",
    sending: "Enviando…",
    sendError: "No se pudo enviar. Inténtalo de nuevo o escribe a",
    captchaError: "Completa primero la verificación.",
    emailLabel: "Tu correo (opcional)",
    emailHint: "Solo para responderte.",
    emailError: "Introduce un correo válido o déjalo vacío.",
    pageEyebrow: "Ayúdanos a hacerlo bien",
    pageTitle: "Informar de un problema",
    pageReasonLabel: "¿Cuál es el problema?",
    pageIntro: "Dinos qué sitio y qué falla. El desarrollador lee cada informe.",
    reinstall: '¿Cambiaste de opinión? Reinstalar',
  },
  it: {
    back: "Torna alla home",
    eyebrow: "Il tuo feedback ci aiuta a migliorare",
    emailNote: "Il tuo messaggio arriva direttamente allo sviluppatore. Lascia la tua email se vuoi una risposta.",
    reasonError: "Scegli prima un motivo.",
    emailHelp: "Preferisci l’email? Scrivi a",
    title: 'Ci dispiace vederti andare via',
    intro: 'Dicci cosa non ha funzionato. Bastano 10 secondi e ci aiuta a sistemarlo per tutti.',
    reasonLabel: "Perché l'hai rimossa?",
    reasons: {
      broke: 'Ha rotto un sito web',
      noEffect: 'Non ha cambiato un sito che uso',
      notNeeded: 'Non mi serve più',
      other: 'Altro',
    },
    hints: {
      broke:
        "Suggerimento: fai clic sull'icona nella barra degli strumenti e scegli «La pagina non si vede bene?» per disattivarla solo su quel sito.",
      noEffect:
        'Alcuni siti hanno solo un design scuro, senza una versione chiara. Dicci quale e cercheremo una soluzione.',
    },
    siteLabel: 'Quale sito? (facoltativo)',
    sitePlaceholder: 'es. dashboard.stripe.com',
    detailsLabel: 'Altro da aggiungere? (facoltativo)',
    submit: "Invia feedback",
    sent: "Grazie! Il tuo feedback è stato inviato.",
    sending: "Invio in corso…",
    sendError: "Invio non riuscito. Riprova o scrivi a",
    captchaError: "Completa prima la verifica.",
    emailLabel: "La tua email (facoltativa)",
    emailHint: "Usata solo per risponderti.",
    emailError: "Inserisci un’email valida o lascia vuoto.",
    pageEyebrow: "Aiutaci a migliorare",
    pageTitle: "Segnala un problema",
    pageReasonLabel: "Qual è il problema?",
    pageIntro: "Dicci quale sito e cosa non va. Lo sviluppatore legge ogni segnalazione.",
    reinstall: 'Hai cambiato idea? Reinstalla',
  },
  ja: {
    back: "ホームに戻る",
    eyebrow: "ご意見が改善につながります",
    emailNote: "メッセージは開発者に直接届きます。返信が必要な場合はメールアドレスを入力してください。",
    reasonError: "先に理由を選んでください。",
    emailHelp: "メールで送りたい場合の連絡先：",
    title: 'ご利用ありがとうございました',
    intro: '何が問題だったか教えてください。10 秒で終わり、すべてのユーザーのための修正に役立ちます。',
    reasonLabel: '削除した理由は？',
    reasons: {
      broke: 'ウェブサイトの表示が壊れた',
      noEffect: 'よく使うサイトで効果がなかった',
      notNeeded: 'もう必要なくなった',
      other: 'その他',
    },
    hints: {
      broke: '次回は、ツールバーのアイコンから「ページの表示がおかしい？」を選ぶと、そのサイトだけオフにできます。',
      noEffect:
        'ダークデザインしかなく、切り替えられるライト版がないサイトもあります。サイト名を教えていただければ対応を検討します。',
    },
    siteLabel: 'どのサイト？（任意）',
    sitePlaceholder: '例: dashboard.stripe.com',
    detailsLabel: 'その他（任意）',
    submit: "フィードバックを送信",
    sent: "ありがとうございます。フィードバックを送信しました。",
    sending: "送信中…",
    sendError: "送信できませんでした。もう一度お試しいただくか、こちらまでご連絡ください：",
    captchaError: "先に上の確認を完了してください。",
    emailLabel: "メールアドレス（任意）",
    emailHint: "返信のためだけに使います。",
    emailError: "有効なメールアドレスを入力するか、空欄のままにしてください。",
    pageEyebrow: "改善にご協力ください",
    pageTitle: "問題を報告",
    pageReasonLabel: "どんな問題ですか？",
    pageIntro: "どのサイトで何が起きたか教えてください。すべての報告に開発者が目を通します。",
    reinstall: '気が変わりましたか？再インストール',
  },
  ko: {
    back: "홈으로 돌아가기",
    eyebrow: "의견이 더 나은 경험을 만듭니다",
    emailNote: "메시지는 개발자에게 바로 전달됩니다. 답장을 원하시면 이메일을 남겨 주세요.",
    reasonError: "먼저 이유를 선택해 주세요.",
    emailHelp: "이메일이 편하신가요? 다음 주소로 보내 주세요:",
    title: '떠나신다니 아쉽습니다',
    intro: '무엇이 문제였는지 알려 주세요. 10초면 충분하며 모두를 위한 수정에 도움이 됩니다.',
    reasonLabel: '삭제한 이유는 무엇인가요?',
    reasons: {
      broke: '웹사이트가 깨졌어요',
      noEffect: '자주 쓰는 사이트에서 효과가 없었어요',
      notNeeded: '더 이상 필요하지 않아요',
      other: '기타',
    },
    hints: {
      broke: '다음에는 툴바 아이콘을 클릭하고 "페이지가 깨져 보이나요?"를 선택하면 해당 사이트에서만 끌 수 있습니다.',
      noEffect:
        '일부 사이트는 어두운 디자인만 있고 전환할 밝은 버전이 없습니다. 어떤 사이트인지 알려 주시면 해결 방법을 검토하겠습니다.',
    },
    siteLabel: '어떤 사이트인가요? (선택)',
    sitePlaceholder: '예: dashboard.stripe.com',
    detailsLabel: '더 하실 말씀이 있나요? (선택)',
    submit: "피드백 보내기",
    sent: "감사합니다! 피드백이 전송되었습니다.",
    sending: "보내는 중…",
    sendError: "전송하지 못했습니다. 다시 시도하거나 다음 주소로 보내 주세요:",
    captchaError: "먼저 위의 확인을 완료해 주세요.",
    emailLabel: "이메일 (선택)",
    emailHint: "답장에만 사용됩니다.",
    emailError: "올바른 이메일을 입력하거나 비워 두세요.",
    pageEyebrow: "더 나아지도록 도와주세요",
    pageTitle: "문제 신고",
    pageReasonLabel: "어떤 문제인가요?",
    pageIntro: "어떤 사이트에서 무엇이 문제인지 알려 주세요. 모든 신고를 개발자가 직접 읽습니다.",
    reinstall: '마음이 바뀌셨나요? 다시 설치',
  },
  pt: {
    back: "Voltar ao início",
    eyebrow: "Sua opinião nos ajuda a melhorar",
    emailNote: "Sua mensagem vai direto para o desenvolvedor. Deixe seu e-mail se quiser uma resposta.",
    reasonError: "Escolha um motivo primeiro.",
    emailHelp: "Prefere e-mail? Escreva para",
    title: 'Que pena ver você partir',
    intro: 'Conte o que deu errado. Leva 10 segundos e nos ajuda a corrigir para todos.',
    reasonLabel: 'Por que você a removeu?',
    reasons: {
      broke: 'Ela quebrou um site',
      noEffect: 'Não mudou um site que eu uso',
      notNeeded: 'Não preciso mais dela',
      other: 'Outro motivo',
    },
    hints: {
      broke:
        'Dica: clique no ícone da barra de ferramentas e escolha "A página está com problemas?" para desativá-la só naquele site.',
      noEffect:
        'Alguns sites só têm um design escuro, sem versão clara. Diga qual é e vamos estudar uma solução.',
    },
    siteLabel: 'Qual site? (opcional)',
    sitePlaceholder: 'ex.: dashboard.stripe.com',
    detailsLabel: 'Algo mais? (opcional)',
    submit: "Enviar feedback",
    sent: "Obrigado! Seu feedback foi enviado.",
    sending: "Enviando…",
    sendError: "Não foi possível enviar. Tente novamente ou escreva para",
    captchaError: "Conclua a verificação primeiro.",
    emailLabel: "Seu e-mail (opcional)",
    emailHint: "Usado apenas para responder a você.",
    emailError: "Digite um e-mail válido ou deixe em branco.",
    pageEyebrow: "Ajude-nos a acertar",
    pageTitle: "Informar um problema",
    pageReasonLabel: "Qual é o problema?",
    pageIntro: "Diga qual site e o que deu errado. O desenvolvedor lê cada relato.",
    reinstall: 'Mudou de ideia? Reinstalar',
  },
  ru: {
    back: "На главную",
    eyebrow: "Ваш отзыв помогает нам стать лучше",
    emailNote: "Сообщение придёт напрямую разработчику. Оставьте email, если хотите получить ответ.",
    reasonError: "Сначала выберите причину.",
    emailHelp: "Удобнее по почте? Напишите на",
    title: 'Жаль, что вы уходите',
    intro: 'Расскажите, что пошло не так. Это займёт 10 секунд и поможет исправить проблему для всех.',
    reasonLabel: 'Почему вы удалили расширение?',
    reasons: {
      broke: 'Оно сломало сайт',
      noEffect: 'Оно ничего не изменило на нужном сайте',
      notNeeded: 'Оно мне больше не нужно',
      other: 'Другое',
    },
    hints: {
      broke:
        'Совет: нажмите на значок на панели инструментов и выберите «Страница выглядит сломанной?», чтобы отключить расширение только на этом сайте.',
      noEffect:
        'У некоторых сайтов есть только тёмный дизайн без светлой версии. Сообщите, какой это сайт, и мы поищем решение.',
    },
    siteLabel: 'Какой сайт? (необязательно)',
    sitePlaceholder: 'например, dashboard.stripe.com',
    detailsLabel: 'Что-нибудь ещё? (необязательно)',
    submit: "Отправить отзыв",
    sent: "Спасибо! Ваш отзыв отправлен.",
    sending: "Отправка…",
    sendError: "Не удалось отправить. Попробуйте ещё раз или напишите на",
    captchaError: "Сначала пройдите проверку выше.",
    emailLabel: "Ваш email (необязательно)",
    emailHint: "Используется только для ответа вам.",
    emailError: "Введите корректный email или оставьте поле пустым.",
    pageEyebrow: "Помогите нам сделать лучше",
    pageTitle: "Сообщить о проблеме",
    pageReasonLabel: "В чём проблема?",
    pageIntro: "Расскажите, на каком сайте и что пошло не так. Разработчик читает каждое сообщение.",
    reinstall: 'Передумали? Установить снова',
  },
};

/** 插件传来的是 UI 语言（en-US、zh-CN、pt-BR…），按主语言匹配，未知语言回落英文 */
export const resolveCopy = (lang?: string) => {
  const primary = (lang ?? '').toLowerCase().split(/[-_]/)[0];
  const locale = Object.hasOwn(COPY, primary) ? primary : 'en';
  return { locale, copy: COPY[locale] };
};
