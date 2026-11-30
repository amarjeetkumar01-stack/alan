import { services } from "../content";

/** Rows with a big mono number. Hover: paper-2 fills from the left, the arrow turns to point up-right. */
export default function Services() {
  return (
    <section id="services" className="section services" aria-labelledby="services-title">
      <div className="container">
        <p className="label" data-reveal="fade" data-thread-anchor>Services</p>
        <h2 id="services-title" className="section-title" data-reveal="heading">How I can <span className="hl">help</span></h2>
        <ul className="service-list">
          {services.map((s) => (
            <li key={s.num} data-reveal="fade">
              <a className="service-row" href="#contact">
                <span className="service-fill" aria-hidden="true" />
                <span className="service-num">{s.num}</span>
                <span className="service-title">{s.title}</span>
                <span className="service-desc">{s.desc}</span>
                <span className="service-arrow" aria-hidden="true">→</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
