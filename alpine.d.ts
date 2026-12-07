declare module "@alpinejs/csp" {
  import Alpine from "alpinejs";
  export = Alpine;

  declare global {
    interface Window {
      Alpine: Alpine;
    }
  }
}
