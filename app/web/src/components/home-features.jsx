import React from "react";
import { useFileDrop, useReviewStart } from "./review-entry.jsx";
import { routePath } from "../services/shared-path.js";
import { setGuideSurface, useGuideSurface } from "../services/guide-navigation.js";
import "../styles/home-features.css";
const FEATURES = [{ name: "library", title: "템플릿 라이브러리", image: "/assets/home/template-library-illustration.webp", alt: "서로 다른 PPT 레이아웃이 담긴 파일꽂이", description: "업종과 과제에 맞는 PPT 레이아웃을 찾고, 고객 요구사항부터 완성된 제안서까지 담긴 샘플 시나리오를 활용하세요." }, { name: "spatial", title: "공간 조감도", image: "/assets/home/spatial-planning-illustration.webp", alt: "평면도 위에 제품과 가구를 배치한 입체 공간 모형", description: "고객 공간에 제품과 가구를 배치하고 2D 평면도와 3D 조감도로 확인하세요. 완성한 배치를 제안서에 담을 수 있습니다." }, { name: "sim", title: "제안 시뮬레이션", image: "/assets/home/proposal-simulation-illustration.webp", alt: "테이블을 사이에 두고 고객 미팅을 연습하는 두 사람", description: "가상 고객과 미팅을 연습하고, 고객의 질문과 반론에 답해 보세요. 미팅 후 총평에서 보완할 점을 확인할 수 있습니다." }, { name: "reviews", title: "제안서 검토", image: "/assets/home/proposal-review-illustration.webp", alt: "돋보기와 평가 기준이 놓인 제안서", description: "제안서 파일을 올리거나 WinMate에서 작성한 제안서를 선택해 평가받으세요. 기준별 근거와 개선 의견을 확인할 수 있습니다." }, { name: "guide", title: "사용 가이드", image: "/assets/home/usage-guide-illustration.webp", alt: "재생 기호와 단계별 확인 표시가 있는 펼친 안내서", description: "제안서 시작부터 PPTX 내보내기까지, 기능별 실제 화면과 단계별 영상으로 사용법을 익히세요." }];
function FeatureAction({ name, go, guideOpen, className, label, children }) {
  if (name === "guide") {
    return <button type="button" className={className} aria-label={label} aria-haspopup="dialog" aria-expanded={guideOpen} onClick={(event) => setGuideSurface({ kind: "menu", opener: event.currentTarget })}>
      {children}
    </button>;
  }
  return <a className={className} aria-label={label} href={routePath({ name })} onClick={(event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go({ name });
  }}>
    {children}
  </a>;
}
export function HomeFeatures({ go }) {
  const guide = useGuideSurface();
  const { onFiles, confirmation } = useReviewStart(go);
  const reviewDrop = useFileDrop(onFiles);
  return <div className="home-feature-section">
    <header className="home-feature-intro">
      <h2><span>WinMate</span> 를 소개드립니다!</h2>
      <p>고객 요건을 분석하고 전략에 맞춰 제안서 레이아웃을 구성하는 B2B AI 에이전트입니다.</p>
    </header>
    <ul className="home-features" aria-label="WinMate 기능">
      {FEATURES.map(({ name, title, image, alt, description }) => <li className={"home-feature" + (name === "reviews" && reviewDrop.over ? " is-dragging" : "")} key={name} {...name === "reviews" ? reviewDrop.bind : {}}>
        <FeatureAction name={name} go={go} guideOpen={!!guide} className="home-feature-art" label={`${title} 열기 (일러스트)`}>
          <img className="home-feature-image" src={image} alt={alt} width="1120" height="700" loading="lazy" decoding="async" />
        </FeatureAction>
        <div className="home-feature-copy">
          <h3>
            <FeatureAction name={name} go={go} guideOpen={!!guide} className="home-feature-link" label={name === "guide" ? `${title} 열기` : void 0}>
              {title}
            </FeatureAction>
          </h3>
          <p>{description}</p>
        </div>
      </li>)}
    </ul>
    {confirmation}
  </div>;
}
