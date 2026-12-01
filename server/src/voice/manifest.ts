// 기본 목소리 모델 목록 — 공식 안내가 고정한 판(revision)만 받는다(supertone-inc/supertonic nodejs/README 「Archived model download」).
// 크기 · sha256 은 2026-12-01 그 판에서 받은 파일로 확인한 값(onnx 는 Hugging Face 의 LFS oid 와 같음). 받은 파일이 다르면 버린다
export const SUPERTONIC = {
  name: 'Supertonic 3',
  repo: 'supertone-oss-archive/supertonic-3',
  revision: 'aafc6e32416a594460b32413efc49d7fe4ce6d46',
  license: 'BigScience OpenRAIL-M',
  licenseUrl: 'https://huggingface.co/Supertone/supertonic-3/blob/main/LICENSE',
  files: [
    { path: 'onnx/duration_predictor.onnx', size: 3_700_147, sha256: 'c3eb91414d5ff8a7a239b7fe9e34e7e2bf8a8140d8375ffb14718b1c639325db' },
    { path: 'onnx/text_encoder.onnx', size: 36_416_150, sha256: 'c7befd5ea8c3119769e8a6c1486c4edc6a3bc8365c67621c881bbb774b9902ff' },
    { path: 'onnx/vector_estimator.onnx', size: 256_534_781, sha256: '883ac868ea0275ef0e991524dc64f16b3c0376efd7c320af6b53f5b780d7c61c' },
    { path: 'onnx/vocoder.onnx', size: 101_424_195, sha256: '085de76dd8e8d5836d6ca66826601f615939218f90e519f70ee8a36ed2a4c4ba' },
    { path: 'onnx/tts.json', size: 8_253, sha256: '42078d3aef1cd43ab43021f3c54f47d2d75ceb4e75f627f118890128b06a0d09' },
    { path: 'onnx/unicode_indexer.json', size: 277_676, sha256: '9bf7346e43883a81f8645c81224f786d43c5b57f3641f6e7671a7d6c493cb24f' },
    { path: 'voice_styles/F1.json', size: 292_046, sha256: 'bbdec6ee00231c2c742ad05483df5334cab3b52fda3ba38e6a07059c4563dbc2' },
    { path: 'voice_styles/F2.json', size: 292_423, sha256: '7c722c6a72707b1a77f035d67f0d1351ba187738e06f7683e8c72b1df3477fc6' },
    { path: 'voice_styles/F3.json', size: 290_794, sha256: '12f6ef2573baa2defa1128069cb59f203e3ab67c92af77b42df8a0e3a2f7c6ab' },
    { path: 'voice_styles/F4.json', size: 291_808, sha256: 'c2fa764c1225a76dfc3e2c73e8aa4f70d9ee48793860eb34c295fff01c2e032b' },
    { path: 'voice_styles/F5.json', size: 291_479, sha256: '45966e73316415626cf41a7d1c6f3b4c70dbc1ba2bee5c1978ef0ce33244fc8d' },
    { path: 'voice_styles/M1.json', size: 291_748, sha256: 'e35604687f5d23694b8e91593a93eec0e4eca6c0b02bb8ed69139ab2ea6b0a5b' },
    { path: 'voice_styles/M2.json', size: 292_055, sha256: 'b76cbf62bac707c710cf0ae5aba5e31eea1a6339a9734bfae33ab98499534a50' },
    { path: 'voice_styles/M3.json', size: 290_198, sha256: 'ea1ac35ccb91b0d7ecad533a2fbd0eec10c91513d8951e3b25fbba99954e159b' },
    { path: 'voice_styles/M4.json', size: 291_522, sha256: 'ca8eefad4fcd989c9379032ff3e50738adc547eeb5e221b82593a6d7b3bac303' },
    { path: 'voice_styles/M5.json', size: 291_469, sha256: 'dd22b92740314321f8ae11c5e87f8dd60d060f15dd3a632b5adf77f471f77af2' },
  ],
} as const;

export const supertonicTotalBytes = SUPERTONIC.files.reduce((n, f) => n + f.size, 0);
export const supertonicUrl = (file: string) => `https://huggingface.co/${SUPERTONIC.repo}/resolve/${SUPERTONIC.revision}/${file}`;
