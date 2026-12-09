// three.js r170 공식 배포본(vendor/three)을 불러와, 게임 코드가 쓰는 전역 THREE로 묶는다.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
window.THREE = Object.assign({}, THREE, { GLTFLoader });
