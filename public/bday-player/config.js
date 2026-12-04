/* Turns the surprise data sent by the host page (window.BDY_CONFIG) into the values the
   chapters need. Everything the creator can edit comes through here. */
(function () {
  var C = window.BDY_CONFIG || {};

  function esc(v) {
    return String(v == null ? "" : v).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function ordinal(n) {
    var s = ["th", "st", "nd", "rd"];
    var v = n % 100;
    return n + (s[(v - 20) % 10] || s[v] || s[0]);
  }
  var MONTHS = ["JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE", "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"];
  var pad = function (n) {
    return (n < 10 ? "0" : "") + n;
  };

  var name = String(C.name || "").trim() || "You";
  var age = Math.max(1, Math.min(120, parseInt(C.age, 10) || 20));

  var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(C.date || ""));
  var y = m ? +m[1] : new Date().getFullYear();
  var mo = m ? +m[2] : 1;
  var d = m ? +m[3] : 1;
  var monthName = MONTHS[Math.max(0, Math.min(11, mo - 1))];

  var memories = (C.memories || []).filter(function (x) {
    return x && x.img;
  });

  window.BdyCfg = {
    esc: esc,
    name: name,
    NAME: name.toUpperCase(),
    age: age,
    ordinal: ordinal(age),
    year: y,
    dateStamp: d + " " + monthName + " " + y,
    letterStamp: pad(d) + "." + pad(mo),
    receiptDate: d + " " + monthName.slice(0, 3),
    hint: C.hint || "Your birthday date, month and year (numbers only)",
    codeLength: Math.max(4, Math.min(8, parseInt(C.codeLength, 10) || 8)),
    heroNote: C.heroNote || "",
    salutation: C.salutation || "My dearest " + name.toUpperCase() + ",",
    paragraphs: C.paragraphs && C.paragraphs.length ? C.paragraphs : [],
    signature: C.signature || "",
    prizeTitle: C.prizeTitle || "UNLIMITED HUGS",
    prizeSub: C.prizeSub || "",
    atmPin: String(C.atmPin || "0000").replace(/\D/g, "").padStart(4, "0").slice(0, 4),
    atmHint: C.atmHint || "day + month of your birthday",
    memories: memories,
    balance: C.balance && C.balance.length ? C.balance : [],
    giftParagraphs: C.giftParagraphs || [],
    coupons: C.coupons || [],
    canReply: !!C.canReply,
  };
})();
