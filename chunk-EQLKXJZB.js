import{a as X}from"./chunk-ECDUWEZX.js";import{a as W}from"./chunk-CM3LWBQX.js";import"./chunk-7COA7D2Z.js";import{d as K,h as G,p as J,q as Q,r as Z,u as H}from"./chunk-D7U3FS5Z.js";import{b as U}from"./chunk-XN566GMB.js";import{$a as f,Da as $,Kb as F,Lb as L,Ma as _,N as C,Na as w,Pa as R,Qa as E,Ra as O,S as h,Sa as b,T as x,Ta as i,Tb as T,Ua as o,Va as S,Y as z,Za as B,a as D,b as N,bb as m,cc as q,da as c,ib as V,kb as s,lb as p,mb as v,nb as j,pb as A,qb as M,ra as l,rb as k}from"./chunk-XUFBZU6W.js";function Y(n){return new Intl.NumberFormat("es-PE",{style:"currency",currency:"PEN",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n??0))}function ae({items:n}){let t=n.reduce((e,a)=>{let d=String(a.numeroBoleta??"").trim().match(/^B001-(\d{1,6})$/i);return d?Math.max(e,Number(d[1]??0)):e},0);return`B001-${String(t+1).padStart(6,"0")}`}function oe(n){let t=n.idPedido??"-",e=String(n.fechaPedido??"Sin fecha"),a=String(n.estado??"sin estado"),r=Number(n.total??0),d=n.cliente,g=[d?.nombre,d?.apellido].filter(Boolean).join(" ").trim(),P=Y(r);return[`Pedido #${t}`,g||null,e,a,P].filter(Boolean).join(" \xB7 ")}var I={resource:"pedidos",labelKey:"idPedido",valueKey:"idPedido",displayWith:oe},ee={key:"boletas",idKey:"idBoleta",title:"Boletas",description:"Administra comprobantes vinculados a pedidos y controla su impresion.",createLabel:"boleta",emptyState:"Todav\xEDa no hay boletas registradas.",searchableFields:["numeroBoleta","idPedido","datosCliente","datosEmpleado"],pagination:{enabled:!0,pageSize:5,pageSizeOptions:[5,10,15,20,50],sortBy:"idBoleta",direction:"desc"},importExport:{enabled:!0,defaultFormat:"excel",formats:["excel","csv"]},columns:[{key:"numeroBoleta",label:"Numero"},{key:"idPedido",label:"Pedido",type:"lookup",lookup:I,renderLines:(n,t)=>{let e=t.lookupOption(I,n.idPedido),a=n.idPedido??e?.idPedido??"-",r=e?.cliente,d=[r?.nombre,r?.apellido].filter(Boolean).join(" ").trim(),g=String(e?.fechaPedido??"Sin fecha"),P=String(e?.estado??"Sin estado"),ie=e?.total??0;return[[`Pedido #${a}`,d||null].filter(Boolean).join(" \xB7 "),g,P,Y(ie)]}},{key:"total",label:"Total",type:"currency"},{key:"igv",label:"IGV",type:"currency"},{key:"totalConIgv",label:"Total + IGV",type:"currency"},{key:"impresa",label:"Impresa",type:"boolean"},{key:"fechaEmision",label:"Emision",type:"datetime"}],fields:[{key:"numeroBoleta",label:"Numero de boleta",type:"text",required:!0,maxLength:20,readonly:!0,createValue:ae,helpText:"Se genera automaticamente."},{key:"idPedido",label:"Pedido",type:"select",required:!0,lookup:I,pickerOnly:!0,pickerMode:"modal",pickerButtonLabel:"Buscar pedido",selectionQueryParam:"pedidoSeleccionado",helpText:"Selecciona un pedido que todavia no tenga boleta registrada.",usedValues:{resource:"boletas",valueKey:"idPedido",hideUsedOnCreate:!0}},{key:"total",label:"Total",type:"currency",hiddenInForm:!0},{key:"igv",label:"IGV",type:"currency",min:0,integerDigits:8,fractionDigits:2,step:"0.01"},{key:"datosCliente",label:"Datos cliente",type:"textarea",hiddenInForm:!0},{key:"datosEmpleado",label:"Datos empleado",type:"textarea",hiddenInForm:!0},{key:"impresa",label:"Impresa",type:"checkbox"}]};function te(n,t){let e=se(n),a=re(n),r=n.pedido?.idPedido??n.idPedido??"-";return`<!doctype html>
<html lang="es">
  <head>
    <meta charset="utf-8" />
    <title>Boleta ${u(n.numeroBoleta)}</title>
    <style>
      :root {
        color-scheme: light;
        font-family: "Segoe UI", Arial, sans-serif;
      }
      * {
        box-sizing: border-box;
      }
      body {
        margin: 0;
        padding: 8px;
        background: #f5f5f5;
        color: #111;
      }
      .receipt {
        width: 80mm;
        max-width: 80mm;
        margin: 0 auto;
        background: #fff;
        border: 1px solid #222;
        padding: 14px 12px 10px;
      }
      .center {
        text-align: center;
      }
      .brand {
        margin: 0 0 4px;
        font-size: 24px;
        font-weight: 800;
        font-style: italic;
        letter-spacing: 0.02em;
      }
      .company-line {
        margin: 0;
        font-size: 11px;
        line-height: 1.25;
      }
      .doc-type {
        margin: 10px 0 6px;
        font-size: 13px;
        font-weight: 800;
      }
      .doc-number {
        margin: 0 0 10px;
        font-size: 14px;
        font-weight: 800;
      }
      .section {
        margin: 8px 0;
      }
      .meta-row {
        display: flex;
        gap: 8px;
        justify-content: space-between;
        align-items: flex-start;
        margin: 2px 0;
        font-size: 11px;
      }
      .meta-label {
        font-weight: 700;
        flex: 0 0 auto;
      }
      .meta-value {
        text-align: right;
        flex: 1 1 auto;
        white-space: pre-wrap;
      }
      .divider {
        border-top: 1px dashed #222;
        margin: 10px 0;
      }
      .items-head,
      .item-row {
        display: grid;
        grid-template-columns: 1fr 34px 52px 58px;
        gap: 6px;
        align-items: start;
      }
      .items-head {
        font-size: 10px;
        font-weight: 800;
        text-transform: uppercase;
        margin-bottom: 6px;
      }
      .item-row {
        font-size: 10px;
        padding: 5px 0;
        border-top: 1px dotted #bbb;
      }
      .item-row:first-of-type {
        border-top: 0;
      }
      .item-name {
        font-weight: 700;
        display: block;
      }
      .item-code {
        display: block;
        margin-top: 2px;
        font-size: 9px;
      }
      .numeric {
        text-align: right;
      }
      .summary-row {
        display: flex;
        justify-content: space-between;
        gap: 8px;
        margin: 3px 0;
        font-size: 11px;
      }
      .summary-row.total {
        margin-top: 8px;
        font-size: 13px;
        font-weight: 800;
      }
      .muted {
        font-size: 10px;
      }
      .footer {
        text-align: center;
        font-size: 10px;
        margin-top: 12px;
      }
      @media print {
        body {
          padding: 0;
          background: white;
        }
        .receipt {
          width: 80mm;
          max-width: 80mm;
          border: 0;
        }
      }
    </style>
    <script>
      window.addEventListener('load', () => {
        window.setTimeout(() => {
          window.focus();
          window.print();
        }, 180);
      });
      window.addEventListener('afterprint', () => {
        window.setTimeout(() => window.close(), 120);
      });
    <\/script>
  </head>
  <body>
    <main class="receipt">
      <section class="center">
        <h1 class="brand">Josue Farma</h1>
        <p class="company-line">BOTIQUIN & BAZAR</p>
        <p class="company-line">RUC 20512009000</p>
        <p class="company-line">Central: Av. Principal 123 - Trujillo</p>
        <p class="company-line">Tel: 2130760</p>
        <p class="doc-type">BOLETA ELECTRONICA</p>
        <p class="doc-number">${u(n.numeroBoleta)}</p>
      </section>

      <div class="divider"></div>

      <section class="section">
        <div class="meta-row">
          <span class="meta-label">Fecha emision</span>
          <span class="meta-value">${u(t.issueDate)}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Pedido venta</span>
          <span class="meta-value">${u(String(r))}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Cliente</span>
          <span class="meta-value">${u(t.clientSummary)}</span>
        </div>
        <div class="meta-row">
          <span class="meta-label">Responsable</span>
          <span class="meta-value">${u(t.userSummary)}</span>
        </div>
      </section>

      <div class="divider"></div>

      <section class="section">
        <div class="items-head">
          <span>Descripcion</span>
          <span class="numeric">Cant.</span>
          <span class="numeric">P. Unit</span>
          <span class="numeric">Importe</span>
        </div>
        ${e}
      </section>

      <div class="divider"></div>

      <section class="section">
        <div class="summary-row">
          <span>Cant. productos</span>
          <strong>${a}</strong>
        </div>
        <div class="summary-row">
          <span>Subtotal</span>
          <strong>${y(t.subtotal)}</strong>
        </div>
        <div class="summary-row">
          <span>IGV</span>
          <strong>${y(t.igv)}</strong>
        </div>
        <div class="summary-row total">
          <span>Total</span>
          <strong>${y(t.total)}</strong>
        </div>
      </section>

      <div class="divider"></div>

      <footer class="footer">
        <div>${n.impresa?"REIMPRESION":"PRIMERA IMPRESION"}</div>
        <div class="muted">Documento generado desde el sistema web.</div>
      </footer>
    </main>
  </body>
</html>`}function y(n){return new Intl.NumberFormat("es-PE",{style:"currency",currency:"PEN",minimumFractionDigits:2,maximumFractionDigits:2}).format(Number(n||0))}function re(n){return(n.pedido?.detalles??[]).reduce((t,e)=>t+Number(e.cantidad??0),0)}function se(n){let t=n.pedido?.detalles??[];return t.length?t.map(e=>{let a=e.producto?.nombre||`Producto #${e.producto?.idProducto??"-"}`,r=e.producto?.codigoBarras?`Codigo: ${e.producto.codigoBarras}`:"",d=Number(e.cantidad??0),g=Number(e.precioUnitario??0),P=Number(e.subtotal??d*g);return`
      <div class="item-row">
        <div>
          <span class="item-name">${u(a)}</span>
          ${r?`<span class="item-code">${u(r)}</span>`:""}
        </div>
        <span class="numeric">${d}</span>
        <span class="numeric">${y(g)}</span>
        <span class="numeric">${y(P)}</span>
      </div>`}).join(""):`
      <div class="item-row">
        <span>No hay detalle disponible para este pedido.</span>
        <span></span>
        <span></span>
        <span></span>
      </div>`}function u(n){return String(n??"").replaceAll("&","&amp;").replaceAll("<","&lt;").replaceAll(">","&gt;").replaceAll('"',"&quot;").replaceAll("'","&#39;")}var le=()=>({standalone:!0}),de=(n,t)=>t.idBoleta;function pe(n,t){if(n&1&&(i(0,"div",3),s(1),o()),n&2){let e=m(2);l(),p(e.errorMessage())}}function ce(n,t){if(n&1&&(i(0,"option",13),s(1),o()),n&2){let e=t.$implicit;b("ngValue",e),l(),p(e)}}function me(n,t){n&1&&(i(0,"div",17)(1,"strong"),s(2,"Cargando boletas..."),o()())}function ge(n,t){n&1&&(i(0,"div",17),s(1,"No hay boletas registradas todav\xEDa."),o())}function ue(n,t){if(n&1){let e=B();i(0,"article",19)(1,"div",27)(2,"div",28)(3,"span",10),s(4),o(),i(5,"h3",7),s(6),o(),i(7,"p",8),s(8),o()(),i(9,"span",29),s(10),o()(),i(11,"div",30)(12,"div",31)(13,"span",32),s(14,"Cliente"),o(),i(15,"p"),s(16),o()(),i(17,"div",31)(18,"span",32),s(19,"Empleado"),o(),i(20,"p"),s(21),o()()(),i(22,"div",33)(23,"div",34)(24,"span"),s(25,"Subtotal"),o(),i(26,"strong"),s(27),M(28,"currency"),o()(),i(29,"div",34)(30,"span"),s(31,"IGV"),o(),i(32,"strong"),s(33),M(34,"currency"),o()(),i(35,"div",35)(36,"span"),s(37,"Total"),o(),i(38,"strong"),s(39),M(40,"currency"),o()()(),i(41,"div",36)(42,"button",37),f("click",function(){let r=h(e).$implicit,d=m(3);return x(d.printBoleta(r))}),s(43),o()()()}if(n&2){let e=t.$implicit,a=m(3);l(4),v("Boleta #",e.idBoleta),l(2),p(e.numeroBoleta),l(2),p(a.pedidoSummary(e)),l(),V("printed",e.impresa)("pending",!e.impresa),l(),v(" ",e.impresa?"Impresa":"Pendiente"," "),l(6),p(a.pedidoClientSummary(e)),l(5),p(a.pedidoUserSummary(e)),l(6),p(k(28,15,e.total??0,"PEN","symbol","1.2-2")),l(6),p(k(34,20,e.igv??0,"PEN","symbol","1.2-2")),l(6),p(k(40,25,a.boletaTotal(e),"PEN","symbol","1.2-2")),l(3),b("disabled",a.printingId()===e.idBoleta),l(),v(" ",a.printingId()===e.idBoleta?"Imprimiendo...":e.impresa?"Reimprimir":"Imprimir"," ")}}function be(n,t){if(n&1){let e=B();i(0,"div",18),E(1,ue,44,30,"article",19,de),o(),i(3,"div",20)(4,"div",21)(5,"strong"),s(6),o(),i(7,"span"),s(8),o()(),i(9,"div",22)(10,"button",23),f("click",function(){h(e);let r=m(2);return x(r.previousPrintPage())}),S(11,"span",24),i(12,"span",16),s(13,"P\xE1gina anterior"),o()(),i(14,"button",25),f("click",function(){h(e);let r=m(2);return x(r.nextPrintPage())}),S(15,"span",26),i(16,"span",16),s(17,"P\xE1gina siguiente"),o()()()()}if(n&2){let e=m(2);l(),O(e.boletas()),l(5),j("P\xE1gina ",e.printPage()+1," de ",e.printTotalPages()),l(2),p(e.printRangeLabel()),l(2),b("disabled",e.printPage()===0),l(4),b("disabled",e.printPage()+1>=e.printTotalPages())}}function fe(n,t){if(n&1){let e=B();i(0,"section",2),_(1,pe,2,1,"div",3),i(2,"article",4)(3,"div",5)(4,"div")(5,"p",6),s(6,"Facturacion y despacho"),o(),i(7,"h2",7),s(8,"Centro de impresion"),o(),i(9,"p",8),s(10," Revisa boletas listas para mostrador o reimpresion sin apretar el listado principal. "),o()(),i(11,"div",9)(12,"span",10),s(13),o(),i(14,"label",11)(15,"span"),s(16,"Mostrar"),o(),i(17,"select",12),f("ngModelChange",function(r){h(e);let d=m();return x(d.changePrintPageSize(r))}),E(18,ce,2,2,"option",13,R),o()(),i(20,"button",14),f("click",function(){h(e);let r=m();return x(r.loadBoletas())}),S(21,"span",15),i(22,"span",16),s(23,"Actualizar impresion"),o()()()(),_(24,me,3,0,"div",17)(25,ge,2,0,"div",17)(26,be,18,5),o()()}if(n&2){let e=m();l(),w(e.errorMessage()?1:-1),l(12),v("",e.printTotalElements()," boletas detectadas"),l(4),b("ngModel",e.printPageSize())("ngModelOptions",A(5,le)),l(),O(e.pageSizeOptions),l(6),w(e.loadingBoletas()?24:e.boletas().length?26:25)}}var ne=class n{route=C(U);destroyRef=C(z);resourceService=C(q);config=ee;boletas=c([]);crudViewMode=c("list");loadingBoletas=c(!0);printingId=c(null);errorMessage=c(null);printPage=c(0);printPageSize=c(5);printTotalElements=c(0);printTotalPages=c(1);pageSizeOptions=[5,10,15,20,50];constructor(){this.route.queryParamMap.pipe(W(this.destroyRef)).subscribe(t=>{this.crudViewMode.set(t.get("vista")==="formulario"?"form":"list")}),this.loadBoletas()}loadBoletas(t=!1){t&&this.printPage.set(0),this.loadingBoletas.set(!0),this.errorMessage.set(null),this.resourceService.listPage({page:this.printPage(),size:this.printPageSize(),sortBy:"idBoleta",direction:"desc"}).subscribe({next:e=>{this.boletas.set(e.content),this.printPage.set(e.page),this.printPageSize.set(e.size),this.printTotalElements.set(e.totalElements),this.printTotalPages.set(Math.max(e.totalPages,1)),this.loadingBoletas.set(!1)},error:e=>{this.errorMessage.set(T(e)),this.loadingBoletas.set(!1)}})}printBoleta(t){let e=window.open("","_blank","width=840,height=720");if(!e){this.errorMessage.set("No se pudo abrir la ventana de impresion. Verifica si el navegador bloqueo el popup.");return}this.printingId.set(t.idBoleta??null);let a=this.buildPrintableDocument(t);if(e.document.open(),e.document.write(a),e.document.close(),e.focus(),!t.impresa&&t.idBoleta){this.resourceService.update(t.idBoleta,N(D({},t),{impresa:!0})).subscribe({next:r=>{this.boletas.update(d=>d.map(g=>g.idBoleta===r.idBoleta?r:g)),this.printingId.set(null)},error:r=>{this.errorMessage.set(T(r)),this.printingId.set(null)}});return}this.printingId.set(null)}boletaTotal(t){return t.totalConIgv!==null&&t.totalConIgv!==void 0?Number(t.totalConIgv):Number(t.total??0)+Number(t.igv??0)}boletaDate(t){return t.fechaEmision||"Fecha no registrada"}handleBoletaSaved(){this.loadBoletas(!0)}printRangeLabel(){if(!this.printTotalElements())return"Sin boletas registradas";let t=this.printPage()*this.printPageSize()+1,e=Math.min(t+this.boletas().length-1,this.printTotalElements());return`Mostrando ${t}-${e} de ${this.printTotalElements()} boletas`}previousPrintPage(){this.printPage()!==0&&(this.printPage.update(t=>t-1),this.loadBoletas())}nextPrintPage(){this.printPage()+1>=this.printTotalPages()||(this.printPage.update(t=>t+1),this.loadBoletas())}changePrintPageSize(t){t!==this.printPageSize()&&(this.printPageSize.set(t),this.printPage.set(0),this.loadBoletas())}pedidoSummary(t){let e=t.pedido;if(!e)return`Pedido #${t.idPedido}`;let a=[`Pedido #${e.idPedido??t.idPedido}`];return e.estado&&a.push(this.capitalize(e.estado)),e.total!==null&&e.total!==void 0&&a.push(y(Number(e.total))),a.join(" \xB7 ")}pedidoClientSummary(t){let e=t.pedido?.cliente;return e?[[e.nombre,e.apellido].filter(Boolean).join(" ").trim(),e.dni?`DNI: ${e.dni}`:null,e.telefono].filter(Boolean).join(`
`)||this.displayEntityData(t.datosCliente,["email"]):this.displayEntityData(t.datosCliente,["email"])}pedidoUserSummary(t){let e=t.pedido?.usuario;return e?[e.nombre,e.apellido].filter(Boolean).join(" ").trim()||this.displayEntityData(t.datosEmpleado,["email"]):this.displayEntityData(t.datosEmpleado,["email"])}displayEntityData(t,e=[]){if(!t)return"Sin datos registrados";try{let a=JSON.parse(t);return Object.entries(a).filter(([r])=>!e.includes(r)).map(([r,d])=>`${this.humanizeKey(r)}: ${d??"-"}`).join(`
`)}catch{return t}}buildPrintableDocument(t){return te(t,{total:this.boletaTotal(t),subtotal:Number(t.total??0),igv:Number(t.igv??0),issueDate:this.boletaDate(t),clientSummary:this.pedidoClientSummary(t),userSummary:this.pedidoUserSummary(t)})}humanizeKey(t){return t.replace(/([a-z])([A-Z])/g,"$1 $2").replaceAll("_"," ").replace(/^\w/,e=>e.toUpperCase())}capitalize(t){return t&&t.charAt(0).toUpperCase()+t.slice(1).toLowerCase()}static \u0275fac=function(e){return new(e||n)};static \u0275cmp=$({type:n,selectors:[["app-boletas-page"]],decls:3,vars:3,consts:[[1,"boletas-page"],[3,"saved","config","resourceService"],[1,"page-shell","print-shell"],[1,"banner","banner-error"],[1,"surface","panel","print-panel"],[1,"panel-header"],[1,"page-kicker"],[1,"panel-title"],[1,"panel-subtitle"],[1,"print-toolbar"],[1,"pill"],[1,"pagination-size"],[1,"field-control","pagination-select",3,"ngModelChange","ngModel","ngModelOptions"],[3,"ngValue"],["type","button","aria-label","Actualizar impresion","title","Actualizar impresion",1,"btn","btn-ghost","btn-icon-only",3,"click"],["aria-hidden","true",1,"btn-icon-glyph","btn-icon-refresh"],[1,"sr-only"],[1,"empty-state"],[1,"print-grid"],[1,"surface","ticket-card"],[1,"pagination-bar"],[1,"pagination-info"],[1,"pagination-controls"],["type","button","aria-label","P\xE1gina anterior","title","P\xE1gina anterior",1,"btn","btn-secondary","btn-icon-only",3,"click","disabled"],["aria-hidden","true",1,"btn-icon-glyph","btn-icon-prev"],["type","button","aria-label","P\xE1gina siguiente","title","P\xE1gina siguiente",1,"btn","btn-secondary","btn-icon-only",3,"click","disabled"],["aria-hidden","true",1,"btn-icon-glyph","btn-icon-next"],[1,"panel-header","ticket-header"],[1,"ticket-header-copy"],[1,"status-pill"],[1,"ticket-meta"],[1,"meta-block"],[1,"meta-label"],[1,"summary-box"],[1,"summary-line"],[1,"summary-line","total"],[1,"form-actions"],["type","button",1,"btn","btn-primary",3,"click","disabled"]],template:function(e,a){e&1&&(i(0,"section",0)(1,"app-resource-page",1),f("saved",function(){return a.handleBoletaSaved()}),o(),_(2,fe,27,6,"section",2),o()),e&2&&(l(),b("config",a.config)("resourceService",a.resourceService),l(),w(a.crudViewMode()==="list"?2:-1))},dependencies:[L,H,Q,Z,J,K,G,X,F],styles:["[_nghost-%COMP%]{display:block}.boletas-page[_ngcontent-%COMP%]{display:grid;gap:1.5rem}.print-shell[_ngcontent-%COMP%]{padding-top:0}.print-panel[_ngcontent-%COMP%]{display:grid;gap:1.5rem}.print-toolbar[_ngcontent-%COMP%]{display:flex;flex-wrap:wrap;gap:.68rem;align-items:center;justify-content:flex-end}.pagination-bar[_ngcontent-%COMP%], .pagination-controls[_ngcontent-%COMP%]{display:flex;gap:.68rem;align-items:center;flex-wrap:wrap}.pagination-bar[_ngcontent-%COMP%]{justify-content:space-between;margin-top:.8rem;padding-top:.8rem;border-top:1px solid rgba(148,163,184,.18)}.pagination-info[_ngcontent-%COMP%]{display:grid;gap:.15rem;font-size:.82rem}.pagination-info[_ngcontent-%COMP%]   strong[_ngcontent-%COMP%]{font-size:.92rem}.pagination-info[_ngcontent-%COMP%]   span[_ngcontent-%COMP%]{color:#475569eb;font-size:.82rem}.pagination-size[_ngcontent-%COMP%]{display:flex;gap:.5rem;align-items:center;width:auto;flex:0 0 auto;color:#1e293beb;font-weight:600;font-size:.88rem}.pagination-select[_ngcontent-%COMP%]{width:3.35rem;min-width:3.35rem;max-width:3.35rem;flex:0 0 3.35rem;min-height:1.95rem;padding:.3rem 1.15rem .3rem .62rem;border-radius:.8rem;appearance:none;-webkit-appearance:none;-moz-appearance:none;background-image:linear-gradient(45deg,transparent 50%,rgba(23,34,40,.9) 50%),linear-gradient(135deg,rgba(23,34,40,.9) 50%,transparent 50%);background-position:calc(100% - .66rem) calc(50% - .1rem),calc(100% - .48rem) calc(50% - .1rem);background-size:.28rem .28rem,.28rem .28rem;background-repeat:no-repeat;font-size:.84rem;text-align:left;font-weight:700}.pagination-controls[_ngcontent-%COMP%]   .btn[_ngcontent-%COMP%]{min-height:2.25rem;padding:.55rem .92rem;font-size:.84rem}.print-grid[_ngcontent-%COMP%]{display:grid;gap:1rem;grid-template-columns:repeat(auto-fit,minmax(320px,1fr))}.ticket-card[_ngcontent-%COMP%]{display:grid;gap:1rem;padding:1.25rem;border:1px solid color-mix(in srgb,var(--border-color, #d1d5db) 82%,white)}.ticket-header[_ngcontent-%COMP%]{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:.9rem;align-items:start}.ticket-header-copy[_ngcontent-%COMP%]{display:grid;gap:.5rem;min-width:0}.ticket-header-copy[_ngcontent-%COMP%]   .pill[_ngcontent-%COMP%]{justify-self:start}.ticket-header[_ngcontent-%COMP%]   .status-pill[_ngcontent-%COMP%]{justify-self:end;align-self:start}.ticket-meta[_ngcontent-%COMP%]{display:grid;gap:.9rem;grid-template-columns:repeat(2,minmax(0,1fr))}.meta-block[_ngcontent-%COMP%]{display:grid;gap:.35rem}.ticket-meta[_ngcontent-%COMP%]   p[_ngcontent-%COMP%]{margin:0;color:var(--muted-color, #4b5563);white-space:pre-wrap;line-height:1.55}.meta-label[_ngcontent-%COMP%]{font-size:.72rem;font-weight:700;text-transform:uppercase;letter-spacing:.08em;color:var(--muted-color, #6b7280)}.summary-box[_ngcontent-%COMP%]{display:grid;gap:.55rem;padding:1rem 1.1rem;border-radius:1rem;background:linear-gradient(180deg,#f8fafcf2,#f1f5f9e6);border:1px solid rgba(148,163,184,.2)}.summary-line[_ngcontent-%COMP%]{display:flex;justify-content:space-between;gap:1rem;color:var(--text-color, #111827)}.summary-line.total[_ngcontent-%COMP%]{padding-top:.5rem;border-top:1px dashed rgba(148,163,184,.45);font-size:1.02rem}.status-pill.printed[_ngcontent-%COMP%]{background:#16a34a1f;color:#166534}.status-pill.pending[_ngcontent-%COMP%]{background:#f59e0b29;color:#92400e}@media(max-width:900px){.ticket-meta[_ngcontent-%COMP%], .ticket-header[_ngcontent-%COMP%]{grid-template-columns:1fr}.ticket-header[_ngcontent-%COMP%]   .status-pill[_ngcontent-%COMP%]{justify-self:start}.print-toolbar[_ngcontent-%COMP%]{justify-content:flex-start}.pagination-bar[_ngcontent-%COMP%]{align-items:stretch}.pagination-size[_ngcontent-%COMP%]{width:auto;align-self:flex-start}.pagination-controls[_ngcontent-%COMP%], .pagination-controls[_ngcontent-%COMP%]   .btn[_ngcontent-%COMP%]{width:100%}}"]})};export{ne as BoletasPageComponent};
