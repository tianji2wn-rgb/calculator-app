import React, { useState, useEffect, useRef } from 'react';
import * as math from 'mathjs';
import katex from 'katex';
import 'katex/dist/katex.min.css';

export default function App() {
  const [librariesLoaded, setLibrariesLoaded] = useState(false);
  
  // 核心计算器状态
  const [powerOn, setPowerOn] = useState(true);
  const [backlightTheme, setBacklightTheme] = useState('blue'); // 'green', 'blue', 'amber'
  const [calculatorMode, setCalculatorMode] = useState('COMP'); // 'COMP', 'MENU', 'BASE_N', 'EQUATION', 'SYSTEM'
  
  // 表达式树编辑状态
  const [nodes, setNodes] = useState([]); // 结构化数学表达式树
  const [cursorPath, setCursorPath] = useState([0]); // 游标位置路径
  const [history, setHistory] = useState([]);
  
  // 侧边栏/二级菜单状态
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('history'); // 'history', 'formulas', 'variables', 'guide'
  
  // 结果状态
  const [result, setResult] = useState(null); // 数字结果或错误文本
  const [sdMode, setSdMode] = useState(0); // 0: 小数, 1: 最简分数, 2: 带分数
  const [ans, setAns] = useState(0); // 上一次的计算结果 (Ans)
  
  // 计算器特殊修饰键状态
  const [shiftActive, setShiftActive] = useState(false);
  const [alphaActive, setAlphaActive] = useState(false);
  const [angleUnit, setAngleUnit] = useState('DEG'); // 'DEG', 'RAD'
  const [mathError, setMathError] = useState(null); // 'Syntax ERROR' or 'Math ERROR'
  
  // 方程求解模式状态
  const [eqType, setEqType] = useState('quad'); 
  const [eqCoeffs, setEqCoeffs] = useState({ a: '', b: '', c: '', d: '' });
  const [eqResults, setEqResults] = useState(null);
  
  // 方程组模式状态
  const [sysType, setSysType] = useState('2var'); 
  const [sysCoeffs, setSysCoeffs] = useState([
    { a: '', b: '', c: '' },
    { a: '', b: '', c: '' }
  ]);
  const [sysResults, setSysResults] = useState(null);
  
  // 进制模式状态
  const [baseNInput, setBaseNInput] = useState('');
  const [baseNMode, setBaseNMode] = useState('DEC'); 
  const [baseNResult, setBaseNResult] = useState({ DEC: '0', HEX: '0', BIN: '0', OCT: '0' });

  // 变量存储器 A, B, C, D, X, Y, M
  const [variables, setVariables] = useState({
    A: 0, B: 0, C: 0, D: 0, X: 0, Y: 0, M: 0
  });
  const [storeMode, setStoreMode] = useState(false);

  // 引用加载
  const mathRef = useRef(null);
  const katexRef = useRef(null);
  const displayContainerRef = useRef(null);

  // 初始化加载本地算法与公式引擎
  useEffect(() => {
    mathRef.current = math;
    katexRef.current = katex;
    setLibrariesLoaded(true);
  }, []);


  // 监听物理键盘
  useEffect(() => {
    const handleGlobalKeyDown = (e) => {
      if (!powerOn) return;
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;

      if (e.key >= '0' && e.key <= '9') {
        pressKey(e.key);
        e.preventDefault();
      } else if (e.key === '.') {
        pressKey('.');
        e.preventDefault();
      } else if (e.key === '+') {
        pressKey('+');
        e.preventDefault();
      } else if (e.key === '-') {
        pressKey('-');
        e.preventDefault();
      } else if (e.key === '*') {
        pressKey('*');
        e.preventDefault();
      } else if (e.key === '/') {
        pressKey('/');
        e.preventDefault();
      } else if (e.key === '(') {
        pressKey('(');
        e.preventDefault();
      } else if (e.key === ')') {
        pressKey(')');
        e.preventDefault();
      } else if (e.key === 'Enter' || e.key === '=') {
        pressKey('=');
        e.preventDefault();
      } else if (e.key === 'Backspace') {
        pressKey('DEL');
        e.preventDefault();
      } else if (e.key === 'Escape') {
        pressKey('AC');
        e.preventDefault();
      } else if (e.key === 'ArrowLeft') {
        pressKey('LEFT');
        e.preventDefault();
      } else if (e.key === 'ArrowRight') {
        pressKey('RIGHT');
        e.preventDefault();
      } else if (e.key === 'ArrowUp') {
        pressKey('UP');
        e.preventDefault();
      } else if (e.key === 'ArrowDown') {
        pressKey('DOWN');
        e.preventDefault();
      }
    };

    window.addEventListener('keydown', handleGlobalKeyDown);
    return () => window.removeEventListener('keydown', handleGlobalKeyDown);
  }, [nodes, cursorPath, powerOn, calculatorMode, baseNInput, baseNMode, result]);

  // ==========================================
  // 2. 机械按键物理触感合成器
  // ==========================================
  const triggerHapticFeedback = (type = 'click') => {
    if (navigator.vibrate) {
      navigator.vibrate(12);
    }
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gainNode = audioCtx.createGain();
      
      osc.connect(gainNode);
      gainNode.connect(audioCtx.destination);
      
      if (type === 'shift') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(1800, audioCtx.currentTime + 0.05);
        gainNode.gain.setValueAtTime(0.04, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.05);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.05);
      } else if (type === 'ac') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(400, audioCtx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(150, audioCtx.currentTime + 0.12);
        gainNode.gain.setValueAtTime(0.08, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.12);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.12);
      } else {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(950, audioCtx.currentTime);
        gainNode.gain.setValueAtTime(0.06, audioCtx.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.03);
        osc.start();
        osc.stop(audioCtx.currentTime + 0.03);
      }
    } catch (e) {}
  };

  // ==========================================
  // 3. 表达式树导航路径定义
  // ==========================================
  const getCursorPositions = (treeNodes, currentPath = []) => {
    let positions = [];
    for (let i = 0; i <= treeNodes.length; i++) {
      positions.push([...currentPath, i]);
      if (i < treeNodes.length) {
        const node = treeNodes[i];
        if (typeof node === 'object' && node !== null) {
          if (node.type === 'frac') {
            positions.push(...getCursorPositions(node.num, [...currentPath, i, 'num']));
            positions.push(...getCursorPositions(node.den, [...currentPath, i, 'den']));
          } else if (node.type === 'sqrt') {
            positions.push(...getCursorPositions(node.body, [...currentPath, i, 'body']));
          } else if (node.type === 'power') {
            positions.push(...getCursorPositions(node.exp, [...currentPath, i, 'exp']));
          } else if (node.type === 'paren') {
            positions.push(...getCursorPositions(node.body, [...currentPath, i, 'body']));
          } else if (node.type === 'func') {
            positions.push(...getCursorPositions(node.body, [...currentPath, i, 'body']));
          } else if (node.type === 'integral') {
            positions.push(...getCursorPositions(node.body, [...currentPath, i, 'body']));
            positions.push(...getCursorPositions(node.lower, [...currentPath, i, 'lower']));
            positions.push(...getCursorPositions(node.upper, [...currentPath, i, 'upper']));
          } else if (node.type === 'derivative') {
            positions.push(...getCursorPositions(node.body, [...currentPath, i, 'body']));
            positions.push(...getCursorPositions(node.val, [...currentPath, i, 'val']));
          }
        }
      }
    }
    return positions;
  };

  const insertNodeAt = (treeNodes, path, nodeToInsert) => {
    if (path.length === 1) {
      const idx = path[0];
      const newNodes = [...treeNodes];
      newNodes.splice(idx, 0, nodeToInsert);
      return newNodes;
    }
    const [head, key, ...tail] = path;
    const newNodes = [...treeNodes];
    newNodes[head] = {
      ...newNodes[head],
      [key]: insertNodeAt(newNodes[head][key], tail, nodeToInsert)
    };
    return newNodes;
  };

  const deleteNodeAt = (treeNodes, path) => {
    const lastIdx = path[path.length - 1];
    if (lastIdx > 0) {
      if (path.length === 1) {
        const newNodes = [...treeNodes];
        newNodes.splice(lastIdx - 1, 1);
        return { nodes: newNodes, newPath: [lastIdx - 1] };
      }
      const [head, key, ...tail] = path;
      const result = deleteNodeAt(treeNodes[head][key], tail);
      const newNodes = [...treeNodes];
      newNodes[head] = {
        ...newNodes[head],
        [key]: result.nodes
      };
      return {
        nodes: newNodes,
        newPath: [head, key, ...result.newPath]
      };
    } else {
      if (path.length > 1) {
        const parentPath = path.slice(0, -2);
        return unpackBlockAt(treeNodes, parentPath);
      }
      return { nodes: treeNodes, newPath: path };
    }
  };

  const unpackBlockAt = (treeNodes, blockPath) => {
    const lastIdx = blockPath[blockPath.length - 1];
    if (blockPath.length === 1) {
      const block = treeNodes[lastIdx];
      let contents = [];
      if (block.type === 'frac') contents = [...block.num, ...block.den];
      else if (block.type === 'sqrt') contents = [...block.body];
      else if (block.type === 'power') contents = [...block.exp];
      else if (block.type === 'paren') contents = [...block.body];
      else if (block.type === 'func') contents = [...block.body];
      else if (block.type === 'integral') contents = [...block.body, ...block.lower, ...block.upper];
      else if (block.type === 'derivative') contents = [...block.body, ...block.val];

      const newNodes = [
        ...treeNodes.slice(0, lastIdx),
        ...contents,
        ...treeNodes.slice(lastIdx + 1)
      ];
      return { nodes: newNodes, newPath: [lastIdx] };
    }
    const [head, key, ...tail] = blockPath;
    const result = unpackBlockAt(treeNodes[head][key], tail);
    const newNodes = [...treeNodes];
    newNodes[head] = {
      ...newNodes[head],
      [key]: result.nodes
    };
    return {
      nodes: newNodes,
      newPath: [head, key, ...result.newPath]
    };
  };

  const isPathEqual = (p1, p2) => {
    if (p1.length !== p2.length) return false;
    return p1.every((v, i) => v === p2[i]);
  };

  // ==========================================
  // 4. 自然显示 LaTeX 编译器 (用于历史记录和 MathJS 转换)
  // ==========================================
  const compileToLaTeX = (treeNodes, activePath = [], currentPath = []) => {
    let latex = "";
    for (let i = 0; i < treeNodes.length; i++) {
      const node = treeNodes[i];
      if (typeof node === 'string') {
        latex += getSymbolLaTeX(node);
      } else {
        const makePlaceholder = (subNodes, subKey) => {
          return subNodes.length === 0 ? "\\square" : compileToLaTeX(subNodes, activePath, [...currentPath, i, subKey]);
        };

        if (node.type === 'frac') {
          latex += `\\frac{${makePlaceholder(node.num, 'num')}}{${makePlaceholder(node.den, 'den')}}`;
        } else if (node.type === 'sqrt') {
          latex += `\\sqrt{${makePlaceholder(node.body, 'body')}}`;
        } else if (node.type === 'power') {
          latex += `^{${makePlaceholder(node.exp, 'exp')}}`;
        } else if (node.type === 'paren') {
          latex += `\\left(${compileToLaTeX(node.body, activePath, [...currentPath, i, 'body'])}\\right)`;
        } else if (node.type === 'func') {
          latex += `${getFuncNameLaTeX(node.name)}\\left(${compileToLaTeX(node.body, activePath, [...currentPath, i, 'body'])}\\right)`;
        } else if (node.type === 'integral') {
          latex += `\\int_{${makePlaceholder(node.lower, 'lower')}}^{${makePlaceholder(node.upper, 'upper')}} {${makePlaceholder(node.body, 'body')}} \\, dx`;
        } else if (node.type === 'derivative') {
          latex += `\\left.\\frac{d}{dx}\\left({${makePlaceholder(node.body, 'body')}}\\right)\\right|_{x=${makePlaceholder(node.val, 'val')}}`;
        }
      }
    }
    return latex;
  };

  const getSymbolLaTeX = (sym) => {
    switch (sym) {
      case '*': return '\\times ';
      case '/': return '\\div ';
      case 'pi': return '\\pi ';
      case 'e': return 'e';
      case 'ans': return '\\text{Ans}';
      default: return sym;
    }
  };

  const getFuncNameLaTeX = (name) => {
    if (name === 'asin') return '\\sin^{-1}';
    if (name === 'acos') return '\\cos^{-1}';
    if (name === 'atan') return '\\tan^{-1}';
    if (name === 'ln') return '\\ln';
    return `\\${name}`;
  };

  // ==========================================
  // 5. MathJS 树解析转换器
  // ==========================================
  const compileToMathJS = (treeNodes) => {
    let mjs = "";
    for (let i = 0; i < treeNodes.length; i++) {
      const node = treeNodes[i];
      if (typeof node === 'string') {
        mjs += getSymbolMathJS(node);
      } else {
        if (node.type === 'frac') {
          mjs += `((${compileToMathJS(node.num) || '0'}) / (${compileToMathJS(node.den) || '1'}))`;
        } else if (node.type === 'sqrt') {
          mjs += `sqrt(${compileToMathJS(node.body) || '0'})`;
        } else if (node.type === 'power') {
          mjs += `^(${compileToMathJS(node.exp) || '1'})`;
        } else if (node.type === 'paren') {
          mjs += `(${compileToMathJS(node.body)})`;
        } else if (node.type === 'func') {
          const bodyStr = compileToMathJS(node.body) || '0';
          if (node.name === 'log') return `log10(${bodyStr})`;
          if (node.name === 'ln') return `log(${bodyStr})`; 
          return `${node.name}(${bodyStr})`;
        } else if (node.type === 'integral') {
          const bodyStr = compileToMathJS(node.body) || '0';
          const lowerStr = compileToMathJS(node.lower) || '0';
          const upperStr = compileToMathJS(node.upper) || '0';
          mjs += `__integrate("${bodyStr}", ${lowerStr}, ${upperStr})`;
        } else if (node.type === 'derivative') {
          const bodyStr = compileToMathJS(node.body) || '0';
          const valStr = compileToMathJS(node.val) || '0';
          mjs += `__derivative("${bodyStr}", ${valStr})`;
        }
      }
    }
    return mjs;
  };

  const getSymbolMathJS = (sym) => {
    switch (sym) {
      case '*': return ' * ';
      case '/': return ' / ';
      case 'pi': return 'pi';
      case 'e': return 'e';
      case 'ans': return 'ans';
      default: return sym;
    }
  };

  const evaluateSimpleFallback = (mjsExpr) => {
    let jsExpr = mjsExpr
      .replace(/pi/g, 'Math.PI')
      .replace(/e/g, 'Math.E')
      .replace(/sin\(/g, 'Math.sin(')
      .replace(/cos\(/g, 'Math.cos(')
      .replace(/tan\(/g, 'Math.tan(')
      .replace(/asin\(/g, 'Math.asin(')
      .replace(/acos\(/g, 'Math.acos(')
      .replace(/atan\(/g, 'Math.atan(')
      .replace(/log10\(/g, 'Math.log10(')
      .replace(/log\(/g, 'Math.log(')
      .replace(/sqrt\(/g, 'Math.sqrt(')
      .replace(/\^/g, '**');

    const evalFunc = new Function('A', 'B', 'C', 'D', 'X', 'Y', 'M', 'ans', `
      try {
        with (Math) {
          return ${jsExpr || '0'};
        }
      } catch (e) {
        throw e;
      }
    `);

    return evalFunc(
      variables.A,
      variables.B,
      variables.C,
      variables.D,
      variables.X,
      variables.Y,
      variables.M,
      ans
    );
  };

  // ==========================================
  // 6. 导航逻辑
  // ==========================================
  const navigateCursor = (direction) => {
    const allPaths = getCursorPositions(nodes);
    const activeIdx = allPaths.findIndex(p => isPathEqual(p, cursorPath));
    if (activeIdx === -1) return;

    if (direction === 'LEFT' && activeIdx > 0) {
      setCursorPath(allPaths[activeIdx - 1]);
    } else if (direction === 'RIGHT' && activeIdx < allPaths.length - 1) {
      setCursorPath(allPaths[activeIdx + 1]);
    } else if (direction === 'UP' || direction === 'DOWN') {
      const current = cursorPath;
      if (current.length > 2) {
        const lastKey = current[current.length - 2];
        if (lastKey === 'num' && direction === 'DOWN') {
          const targetPath = [...current.slice(0, -2), 'den', 0];
          setCursorPath(findClosestValidPath(targetPath, allPaths));
        } else if (lastKey === 'den' && direction === 'UP') {
          const targetPath = [...current.slice(0, -2), 'num', 0];
          setCursorPath(findClosestValidPath(targetPath, allPaths));
        } else if (lastKey === 'upper' && direction === 'DOWN') {
          const targetPath = [...current.slice(0, -2), 'body', 0];
          setCursorPath(findClosestValidPath(targetPath, allPaths));
        } else if (lastKey === 'body' && direction === 'UP') {
          const targetPath = [...current.slice(0, -2), 'upper', 0];
          setCursorPath(findClosestValidPath(targetPath, allPaths));
        } else if (lastKey === 'body' && direction === 'DOWN') {
          const targetPath = [...current.slice(0, -2), 'lower', 0];
          setCursorPath(findClosestValidPath(targetPath, allPaths));
        }
      }
    }
  };

  const findClosestValidPath = (target, allPaths) => {
    const match = allPaths.find(p => isPathEqual(p, target));
    if (match) return match;
    const fallback = allPaths.find(p => p.join(',').startsWith(target.slice(0, -1).join(',')));
    return fallback || [0];
  };

  const numericalIntegrate = (exprString, lower, upper) => {
    if (!mathRef.current) return 0;
    const steps = 150;
    const h = (upper - lower) / steps;
    let sum = 0;
    
    const evaluateAt = (x) => {
      try {
        return mathRef.current.evaluate(exprString, {
          ...variables, x, pi: Math.PI, e: Math.E, ans
        });
      } catch (e) {
        return 0;
      }
    };

    for (let i = 0; i <= steps; i++) {
      const x = lower + i * h;
      const y = evaluateAt(x);
      const weight = (i === 0 || i === steps) ? 1 : (i % 2 === 0 ? 2 : 4);
      sum += weight * y;
    }
    return (h / 3) * sum;
  };

  const numericalDerivative = (exprString, point) => {
    if (!mathRef.current) return 0;
    const h = 1e-6;
    const f = (x) => {
      try {
        return mathRef.current.evaluate(exprString, {
          ...variables, x, pi: Math.PI, e: Math.E, ans
        });
      } catch (e) {
        return 0;
      }
    };
    return (-f(point + 2*h) + 8*f(point + h) - 8*f(point - h) + f(point - 2*h)) / (12 * h);
  };

  const runCOMPCalculation = () => {
    setMathError(null);
    const mjsExpr = compileToMathJS(nodes);
    
    if (!mjsExpr.trim()) {
      setResult(null);
      return;
    }

    try {
      let finalVal;
      
      if (mathRef.current) {
        const degToRad = (v) => v * (Math.PI / 180);
        const radToDeg = (v) => v * (180 / Math.PI);

        const trigEnv = angleUnit === 'DEG' ? {
          sin: (x) => Math.sin(degToRad(x)),
          cos: (x) => Math.cos(degToRad(x)),
          tan: (x) => Math.tan(degToRad(x)),
          asin: (x) => radToDeg(Math.asin(x)),
          acos: (x) => radToDeg(Math.acos(x)),
          atan: (x) => radToDeg(Math.atan(x)),
        } : {};

        const scope = {
          ...variables,
          pi: Math.PI,
          e: Math.E,
          ans,
          ...trigEnv,
          __integrate: (expr, a, b) => numericalIntegrate(expr, a, b),
          __derivative: (expr, pt) => numericalDerivative(expr, pt),
        };

        const evalResult = mathRef.current.evaluate(mjsExpr, scope);
        finalVal = evalResult;
        if (typeof evalResult === 'object' && evalResult.isResultSet) {
          finalVal = evalResult.entries[evalResult.entries.length - 1];
        }
      } else {
        finalVal = evaluateSimpleFallback(mjsExpr);
      }

      if (typeof finalVal === 'number') {
        if (!isFinite(finalVal) || isNaN(finalVal)) {
          setMathError('Math ERROR');
          setResult(null);
        } else {
          setResult(finalVal);
          setAns(finalVal);
          setSdMode(0); 
          
          const rawFormula = compileToLaTeX(nodes, []);
          setHistory(prev => [{ formula: rawFormula, value: finalVal, nodes }, ...prev].slice(0, 50));
        }
      } else if (typeof finalVal === 'object' && finalVal !== null && finalVal.re !== undefined) {
        setResult(`${finalVal.re.toFixed(6)} + ${finalVal.im.toFixed(6)}i`);
      } else {
        setResult(finalVal.toString());
      }
    } catch (err) {
      setMathError('Syntax ERROR');
      setResult(null);
    }
  };

  const solveEquation = () => {
    const a = parseFloat(eqCoeffs.a) || 0;
    const b = parseFloat(eqCoeffs.b) || 0;
    const c = parseFloat(eqCoeffs.c) || 0;
    const d = parseFloat(eqCoeffs.d) || 0;

    if (a === 0) {
      setEqResults("a 必须非 0");
      return;
    }

    if (eqType === 'quad') {
      const disc = b * b - 4 * a * c;
      if (disc >= 0) {
        const x1 = (-b + Math.sqrt(disc)) / (2 * a);
        const x2 = (-b - Math.sqrt(disc)) / (2 * a);
        setEqResults([`x_1 = ${x1.toFixed(6)}`, `x_2 = ${x2.toFixed(6)}`]);
      } else {
        const real = -b / (2 * a);
        const imag = Math.sqrt(-disc) / (2 * a);
        setEqResults([
          `x_1 = ${real.toFixed(6)} + ${imag.toFixed(6)}i`,
          `x_2 = ${real.toFixed(6)} - ${imag.toFixed(6)}i`
        ]);
      }
    } else {
      try {
        const roots = [];
        const f = (x) => a*x*x*x + b*x*x + c*x + d;
        const df = (x) => 3*a*x*x + 2*b*x + c;
        const findRoot = (guess) => {
          let x = guess;
          for (let i = 0; i < 50; i++) {
            const y = f(x);
            const dy = df(x);
            if (Math.abs(dy) < 1e-12) break;
            x = x - y / dy;
          }
          return x;
        };
        const r1 = findRoot(1.0);
        roots.push(`x_1 = ${r1.toFixed(6)} (实根)`);
        setEqResults(roots);
      } catch (err) {
        setEqResults("无解或计算超时");
      }
    }
  };

  const solveSystem = () => {
    try {
      if (sysType === '2var') {
        const a1 = parseFloat(sysCoeffs[0].a) || 0;
        const b1 = parseFloat(sysCoeffs[0].b) || 0;
        const c1 = parseFloat(sysCoeffs[0].c) || 0;
        const a2 = parseFloat(sysCoeffs[1].a) || 0;
        const b2 = parseFloat(sysCoeffs[1].b) || 0;
        const c2 = parseFloat(sysCoeffs[1].c) || 0;

        const det = a1 * b2 - a2 * b1;
        if (Math.abs(det) < 1e-12) {
          setSysResults("无解或多解");
          return;
        }
        const x = (c1 * b2 - c2 * b1) / det;
        const y = (a1 * c2 - a2 * c1) / det;
        setSysResults([`x = ${x.toFixed(6)}`, `y = ${y.toFixed(6)}`]);
      } else {
        setSysResults("计算中...");
        if (mathRef.current) {
          const m = [
            [parseFloat(sysCoeffs[0].a) || 0, parseFloat(sysCoeffs[0].b) || 0, parseFloat(sysCoeffs[0].c) || 0],
            [parseFloat(sysCoeffs[1].a) || 0, parseFloat(sysCoeffs[1].b) || 0, parseFloat(sysCoeffs[1].c) || 0],
            [parseFloat(sysCoeffs[2].a) || 0, parseFloat(sysCoeffs[2].b) || 0, parseFloat(sysCoeffs[2].c) || 0]
          ];
          const constants = [
            parseFloat(sysCoeffs[0].d) || 0,
            parseFloat(sysCoeffs[1].d) || 0,
            parseFloat(sysCoeffs[2].d) || 0
          ];
          const ansVector = mathRef.current.lusolve(m, constants);
          setSysResults([
            `x = ${(ansVector[0][0]).toFixed(6)}`,
            `y = ${(ansVector[1][0]).toFixed(6)}`,
            `z = ${(ansVector[2][0]).toFixed(6)}`
          ]);
        } else {
          setSysResults("需载入MathJS");
        }
      }
    } catch (e) {
      setSysResults("无唯一解");
    }
  };

  const updateBaseN = (inputVal, mode) => {
    setBaseNInput(inputVal);
    try {
      let decimalVal = 0;
      if (mode === 'DEC') decimalVal = parseInt(inputVal, 10);
      else if (mode === 'HEX') decimalVal = parseInt(inputVal, 16);
      else if (mode === 'BIN') decimalVal = parseInt(inputVal, 2);
      else if (mode === 'OCT') decimalVal = parseInt(inputVal, 8);

      if (isNaN(decimalVal)) {
        setBaseNResult({ DEC: '0', HEX: '0', BIN: '0', OCT: '0' });
        return;
      }

      setBaseNResult({
        DEC: decimalVal.toString(10),
        HEX: decimalVal.toString(16).toUpperCase(),
        BIN: decimalVal.toString(2),
        OCT: decimalVal.toString(8)
      });
    } catch (e) {}
  };

  // ==========================================
  // 7. 处理物理面板按键
  // ==========================================
  const pressKey = (keyLabel) => {
    if (keyLabel === 'ON') {
      triggerHapticFeedback('ac');
      setPowerOn(true);
      return;
    }
    if (!powerOn) return;

    triggerHapticFeedback(keyLabel === 'SHIFT' || keyLabel === 'ALPHA' ? 'shift' : keyLabel === 'AC' ? 'ac' : 'click');

    let isShift = shiftActive;
    let isAlpha = alphaActive;
    if (keyLabel === 'SHIFT') {
      setShiftActive(!shiftActive);
      setAlphaActive(false);
      return;
    }
    if (keyLabel === 'ALPHA') {
      setAlphaActive(!alphaActive);
      setShiftActive(false);
      return;
    }

    setShiftActive(false);
    setAlphaActive(false);

    // MODE / SETUP 菜单
    if (calculatorMode === 'MENU') {
      if (keyLabel === '1') setCalculatorMode('COMP');
      else if (keyLabel === '2') {
        setCalculatorMode('BASE_N');
        setBaseNInput('');
        setBaseNResult({ DEC: '0', HEX: '0', BIN: '0', OCT: '0' });
      } else if (keyLabel === '3') {
        setCalculatorMode('EQUATION');
        setEqResults(null);
      } else if (keyLabel === '4') {
        setCalculatorMode('SYSTEM');
        setSysResults(null);
      }
      return;
    }

    if (calculatorMode === 'BASE_N') {
      if (['DEC', 'HEX', 'BIN', 'OCT'].includes(keyLabel)) {
        setBaseNMode(keyLabel);
        setBaseNInput(baseNResult[keyLabel] || '');
        return;
      }
      if (keyLabel === 'AC') {
        setBaseNInput('');
        setBaseNResult({ DEC: '0', HEX: '0', BIN: '0', OCT: '0' });
        return;
      }
      if (keyLabel === 'DEL') {
        const newVal = baseNInput.slice(0, -1);
        updateBaseN(newVal, baseNMode);
        return;
      }
      const isHexChar = /[0-9A-F]/.test(keyLabel);
      if (baseNMode === 'BIN' && !['0', '1'].includes(keyLabel)) return;
      if (baseNMode === 'OCT' && !/[0-7]/.test(keyLabel)) return;
      if (baseNMode === 'DEC' && !/[0-9]/.test(keyLabel)) return;
      if (baseNMode === 'HEX' && !isHexChar) return;

      updateBaseN(baseNInput + keyLabel, baseNMode);
      return;
    }

    if (storeMode) {
      if (['A', 'B', 'C', 'D', 'X', 'Y', 'M'].includes(keyLabel)) {
        setVariables(prev => ({ ...prev, [keyLabel]: result || 0 }));
        setStoreMode(false);
        setResult(`Stored to ${keyLabel}`);
      } else {
        setStoreMode(false);
      }
      return;
    }

    // 检查是否是高阶函数 (sin, cos, tan, ln, log, 及其反函数)
    const isHighOrderFunc = ['sin(', 'cos(', 'tan(', 'asin(', 'acos(', 'atan(', 'ln(', 'log('].includes(keyLabel);

    if (isShift) {
      switch (keyLabel) {
        case 'AC': 
          setPowerOn(false);
          return;
        case 'sin(': 
          insertStructure({ type: 'func', name: 'asin', body: [] });
          return;
        case 'cos(': 
          insertStructure({ type: 'func', name: 'acos', body: [] });
          return;
        case 'tan(': 
          insertStructure({ type: 'func', name: 'atan', body: [] });
          return;
        case 'x^2': 
          insertStructure({ type: 'power', exp: ['3'] });
          return;
        case 'sqrt': 
          insertStructure({ type: 'integral', body: [], lower: [], upper: [] });
          return;
        case 'x^y': 
          insertStructure({ type: 'derivative', body: [], val: [] });
          return;
        case 'MODE': 
          setAngleUnit(prev => prev === 'DEG' ? 'RAD' : 'DEG');
          return;
        case 'RCL': 
          setStoreMode(true);
          setResult("STO Choose Var...");
          return;
        default:
          break; 
      }
    }

    if (isAlpha) {
      if (['A', 'B', 'C', 'D', 'X', 'Y', 'M'].includes(keyLabel)) {
        const varToken = keyLabel;
        const newNodes = insertNodeAt(nodes, cursorPath, varToken);
        setNodes(newNodes);
        setCursorPath([cursorPath[0] + 1]);
        return;
      }
    }

    // 处理结构化高阶函数点击
    if (isHighOrderFunc) {
      const funcName = keyLabel.replace('(', '');
      insertStructure({ type: 'func', name: funcName, body: [] });
      return;
    }

    switch (keyLabel) {
      case 'AC':
        setNodes([]);
        setCursorPath([0]);
        setResult(null);
        setMathError(null);
        break;
      case 'DEL':
        const delResult = deleteNodeAt(nodes, cursorPath);
        setNodes(delResult.nodes);
        setCursorPath(delResult.newPath);
        break;
      case 'LEFT':
        navigateCursor('LEFT');
        break;
      case 'RIGHT':
        navigateCursor('RIGHT');
        break;
      case 'UP':
        navigateCursor('UP');
        break;
      case 'DOWN':
        navigateCursor('DOWN');
        break;
      case '=':
        runCOMPCalculation();
        break;
      case 'MODE':
        setCalculatorMode('MENU');
        break;
      case 'S<=>D':
        handleSDToggle();
        break;
      case 'frac':
        insertStructure({ type: 'frac', num: [], den: [] });
        break;
      case 'sqrt':
        insertStructure({ type: 'sqrt', body: [] });
        break;
      case 'x^y':
        insertStructure({ type: 'power', exp: [] });
        break;
      case 'x^2':
        insertStructure({ type: 'power', exp: ['2'] });
        break;
      case 'Ans':
        const newNodesAns = insertNodeAt(nodes, cursorPath, 'ans');
        setNodes(newNodesAns);
        setCursorPath([cursorPath[0] + 1]);
        break;
      default:
        const isOperator = ['+', '-', '*', '/'].includes(keyLabel);
        const symbol = isOperator ? keyLabel : keyLabel;
        const newNodesNormal = insertNodeAt(nodes, cursorPath, symbol);
        setNodes(newNodesNormal);
        
        const nextPos = getCursorPositions(newNodesNormal);
        const currIdx = nextPos.findIndex(p => isPathEqual(p, cursorPath));
        if (currIdx !== -1 && currIdx < nextPos.length - 1) {
          setCursorPath(nextPos[currIdx + 1]);
        }
        break;
    }
  };

  const insertStructure = (structNode) => {
    const newNodes = insertNodeAt(nodes, cursorPath, structNode);
    setNodes(newNodes);
    if (structNode.type === 'frac') {
      setCursorPath([...cursorPath.slice(0, -1), cursorPath[cursorPath.length - 1], 'num', 0]);
    } else if (structNode.type === 'sqrt' || structNode.type === 'paren' || structNode.type === 'func' || structNode.type === 'derivative') {
      setCursorPath([...cursorPath.slice(0, -1), cursorPath[cursorPath.length - 1], 'body', 0]);
    } else if (structNode.type === 'power') {
      setCursorPath([...cursorPath.slice(0, -1), cursorPath[cursorPath.length - 1], 'exp', 0]);
    } else if (structNode.type === 'integral') {
      setCursorPath([...cursorPath.slice(0, -1), cursorPath[cursorPath.length - 1], 'lower', 0]);
    }
  };

  const handleSDToggle = () => {
    if (result === null || typeof result !== 'number') return;
    setSdMode(prev => (prev + 1) % 3);
  };

  const getSimpleFraction = (val) => {
    const s = val < 0 ? -1 : 1;
    const x = Math.abs(val);
    const tolerance = 1.0e-9;
    let h1 = 1, h2 = 0, k1 = 0, k2 = 1;
    let b = x;
    do {
      const a = Math.floor(b);
      let aux = h1; h1 = a * h1 + h2; h2 = aux;
      aux = k1; k1 = a * k1 + k2; k2 = aux;
      b = 1 / (b - a);
    } while (Math.abs(x - h1 / k1) > x * tolerance);

    return { n: h1, d: k1, s: s };
  };

  const getFormattedResult = (val, mode) => {
    if (val === null) return "";
    if (typeof val === 'string') return val;
    if (isNaN(val)) return "Error: NaN";
    if (!isFinite(val)) return "Infinity";

    try {
      let frac = null;
      if (mathRef.current) {
        frac = mathRef.current.fraction(val);
      } else {
        frac = getSimpleFraction(val);
      }

      if (!frac || frac.d > 20000) {
        return val.toFixed(10).replace(/\.?0+$/, "");
      }
      const sign = frac.s < 0 ? "-" : "";

      if (mode === 1) {
        if (frac.d === 1) return `${sign}${frac.n}`;
        return librariesLoaded ? `\\frac{${frac.n}}{${frac.d}}` : `${sign}${frac.n}/${frac.d}`;
      } else if (mode === 2) {
        if (frac.d === 1) return `${sign}${frac.n}`;
        if (frac.n < frac.d) return librariesLoaded ? `\\frac{${frac.n}}{${frac.d}}` : `${sign}${frac.n}/${frac.d}`;
        const whole = Math.floor(frac.n / frac.d);
        const rem = frac.n % frac.d;
        return librariesLoaded 
          ? `${sign}${whole}\\frac{${rem}}{${frac.d}}` 
          : `${sign}${whole}_${rem}/${frac.d}`;
      } else {
        if (Math.abs(val) > 1e12 || (Math.abs(val) < 1e-7 && val !== 0)) {
          return val.toExponential(7);
        }
        return val.toFixed(10).replace(/\.?0+$/, "");
      }
    } catch (e) {
      return val.toFixed(10).replace(/\.?0+$/, "");
    }
  };

  // ==========================================================
  // 8. 全动态、超紧凑、100% 精确静态蓝游标定位渲染器 (RTDE v2)
  // ==========================================================
  const renderInteractiveNodes = (treeNodes, currentPath = []) => {
    return (
      <span className="inline-flex items-center flex-wrap whitespace-nowrap align-middle">
        {treeNodes.map((node, i) => {
          const nodePath = [...currentPath, i];
          const isActiveCursor = isPathEqual(nodePath, cursorPath);
          
          return (
            <React.Fragment key={i}>
              {/* 字符间的极其紧凑的游标触碰空隙 (w-[2px] 零额外空隙，还原教科书观感) */}
              <span 
                onClick={(e) => { e.stopPropagation(); setCursorPath(nodePath); }}
                className={`h-6 w-[2px] flex items-center justify-center cursor-pointer transition-all duration-100 ${
                  isActiveCursor ? 'bg-blue-600/30' : 'hover:bg-blue-500/10'
                }`}
              >
                {isActiveCursor && <div className="w-[1.5px] h-[1.1em] bg-blue-600 rounded-full" />}
              </span>

              {/* 实体字符/结构块，点击可定位 */}
              <span 
                onClick={(e) => { e.stopPropagation(); setCursorPath([...currentPath, i + 1]); }}
                className="inline-block cursor-pointer hover:bg-blue-500/10 transition-colors duration-100"
              >
                {renderSingleNode(node, [...currentPath, i])}
              </span>
            </React.Fragment>
          );
        })}
        
        {/* 末尾极其紧凑的游标触碰空隙 */}
        {(() => {
          const tailPath = [...currentPath, treeNodes.length];
          const isTailCursor = isPathEqual(tailPath, cursorPath);
          return (
            <span 
              onClick={(e) => { e.stopPropagation(); setCursorPath(tailPath); }}
              className={`h-6 w-[3px] flex items-center justify-center cursor-pointer transition-all duration-100 ${
                isTailCursor ? 'bg-blue-600/30' : 'hover:bg-blue-500/10'
              }`}
            >
              {isTailCursor && <div className="w-[1.5px] h-[1.1em] bg-blue-600 rounded-full" />}
            </span>
          );
        })()}
      </span>
    );
  };

  const renderSingleNode = (node, nodePath) => {
    if (typeof node === 'string') {
      let displaySym = node;
      if (node === '*') displaySym = '×';
      else if (node === '/') displaySym = '÷';
      else if (node === 'pi') displaySym = 'π';
      else if (node === 'ans') displaySym = 'Ans';
      return <span className="font-mono text-sm font-semibold px-[0.5px]">{displaySym}</span>;
    }

    if (node.type === 'frac') {
      return (
        <span className="inline-flex flex-col items-center mx-[1px] align-middle border-b border-slate-500/5 bg-slate-500/5 rounded-[1px]">
          <span className="text-[10px] pb-[1px] border-b border-current px-0.5 min-w-[6px] text-center">
            {renderInteractiveNodes(node.num, [...nodePath, 'num'])}
          </span>
          <span className="text-[10px] pt-[1px] px-0.5 min-w-[6px] text-center">
            {renderInteractiveNodes(node.den, [...nodePath, 'den'])}
          </span>
        </span>
      );
    }

    if (node.type === 'sqrt') {
      return (
        <span className="inline-flex items-center align-middle mx-[1px] bg-slate-500/5 border border-slate-500/5 rounded-[1px]">
          <span className="font-serif text-sm leading-none select-none">√</span>
          <span className="border-t border-current px-0.5 pt-[1px] min-w-[5px]">
            {renderInteractiveNodes(node.body, [...nodePath, 'body'])}
          </span>
        </span>
      );
    }

    if (node.type === 'power') {
      return (
        <span className="inline-flex align-top -mt-1.5 text-[8px] min-w-[4px] bg-slate-500/5 border border-slate-500/5 rounded-[1px]">
          {renderInteractiveNodes(node.exp, [...nodePath, 'exp'])}
        </span>
      );
    }

    // 重构高阶函数显示 (sin cos等附带标准物理括号显示，彻底消除视觉混淆)
    if (node.type === 'func') {
      let showName = node.name;
      if (node.name === 'asin') showName = 'sin⁻¹';
      else if (node.name === 'acos') showName = 'cos⁻¹';
      else if (node.name === 'atan') showName = 'tan⁻¹';
      
      return (
        <span className="inline-flex items-center align-middle">
          {/* 函数前缀 */}
          <span className="font-mono text-sm font-bold text-blue-900/90 dark:text-blue-200/90 mr-[0.5px] italic">{showName}</span>
          {/* 明确的开括号 */}
          <span className="font-mono text-sm font-bold select-none text-slate-700/80 dark:text-slate-300/80">(</span>
          {/* 函数体内置子节点 */}
          <span className="inline-flex items-center">
            {renderInteractiveNodes(node.body, [...nodePath, 'body'])}
          </span>
          {/* 明确的闭括号 */}
          <span className="font-mono text-sm font-bold select-none text-slate-700/80 dark:text-slate-300/80">)</span>
        </span>
      );
    }

    if (node.type === 'integral') {
      return (
        <span className="inline-flex items-center align-middle mx-[1px] bg-slate-500/5 border border-slate-500/5 rounded-[1px] p-0.5">
          <span className="flex flex-col text-[7px] justify-between h-[30px] -mr-[1px] text-center min-w-[6px]">
            <span>{renderInteractiveNodes(node.upper, [...nodePath, 'upper'])}</span>
            <span>{renderInteractiveNodes(node.lower, [...nodePath, 'lower'])}</span>
          </span>
          <span className="text-base leading-none select-none">∫</span>
          <span className="mx-0.5">{renderInteractiveNodes(node.body, [...nodePath, 'body'])}</span>
          <span className="text-[9px] ml-[1px] opacity-80">dx</span>
        </span>
      );
    }

    if (node.type === 'derivative') {
      return (
        <span className="inline-flex items-center align-middle mx-[1px] bg-slate-500/5 border border-slate-500/5 rounded-[1px] p-0.5">
          <span className="text-[9px] select-none mr-[1px]">d/dx(</span>
          <span>{renderInteractiveNodes(node.body, [...nodePath, 'body'])}</span>
          <span className="text-[9px] select-none mx-[1px]">) |</span>
          <span className="text-[7px] mt-[6px] opacity-80">x={renderInteractiveNodes(node.val, [...nodePath, 'val'])}</span>
        </span>
      );
    }

    return null;
  };

  const loadFormulaPreset = (presetNodes) => {
    triggerHapticFeedback('click');
    setNodes(presetNodes);
    const newPaths = getCursorPositions(presetNodes);
    setCursorPath(newPaths[newPaths.length - 1]);
    setResult(null);
    setMathError(null);
    setIsMenuOpen(false); 
  };

  return (
    <div className="fixed inset-0 w-screen h-screen overflow-hidden touch-none select-none bg-slate-950 text-white flex flex-col items-center justify-center">
      
      {/* ==========================================
          计算器主体
          ========================================== */}
      <div className="w-full max-w-[430px] h-full flex flex-col justify-between bg-slate-950 p-4 relative">
        
        {/* 顶部隐蔽控制栏 */}
        <div className="flex justify-between items-center h-8 px-1 shrink-0 border-b border-slate-900">
          <div className="flex gap-2">
            {['blue', 'green', 'amber'].map(theme => (
              <button
                key={theme}
                onClick={() => setBacklightTheme(theme)}
                className={`w-4 h-4 rounded-full border border-slate-800 transition ${
                  theme === 'blue' ? 'bg-sky-400' : theme === 'green' ? 'bg-emerald-400' : 'bg-amber-500'
                } ${backlightTheme === theme ? 'ring-2 ring-white scale-110' : 'opacity-60'}`}
              />
            ))}
          </div>
          
          <span className="text-[10px] font-semibold text-slate-500 tracking-wide">SCIENTIFIC CALCULATOR</span>
          
          <button 
            onClick={() => { triggerHapticFeedback('click'); setIsMenuOpen(!isMenuOpen); }}
            className="w-8 h-6 flex items-center justify-center rounded bg-slate-900 active:bg-blue-600 border border-slate-800 transition"
            title="打开二级菜单"
          >
            <span className="text-sm">☰</span>
          </button>
        </div>

        {/* 太阳能板仿真饰条 */}
        <div className="flex justify-between items-center h-5 px-1 shrink-0 mt-1">
          <span className="text-[11px] font-bold tracking-widest text-slate-400 italic">DIGITAL</span>
          <div className="w-20 h-3 bg-amber-950/80 border border-slate-800 rounded flex gap-0.5 p-0.5 shadow-inner">
            <div className="flex-1 bg-amber-900/35 border-r border-amber-950/50" />
            <div className="flex-1 bg-amber-900/35 border-r border-amber-950/50" />
            <div className="flex-1 bg-amber-900/35" />
          </div>
        </div>

        {/* ==========================================
            LCD 仿真液晶屏幕 (自适应触碰微调)
            ========================================== */}
        <div className={`w-full rounded-xl p-3 relative h-[140px] flex flex-col justify-between overflow-hidden shadow-[inset_0_4px_10px_rgba(0,0,0,0.85)] border transition-all duration-300 shrink-0 ${
          !powerOn 
            ? 'bg-slate-900/95 border-slate-950 text-transparent' 
            : backlightTheme === 'blue'
            ? 'bg-sky-100 border-sky-300 text-sky-950 shadow-[0_0_15px_rgba(56,189,248,0.12)]'
            : backlightTheme === 'green'
            ? 'bg-[rgb(162,185,168)] border-[rgb(120,140,125)] text-slate-900'
            : 'bg-amber-200 border-amber-400 text-amber-950 shadow-[0_0_15px_rgba(245,158,11,0.12)]'
        }`}>
          <div className="absolute inset-0 lcd-mesh opacity-30 pointer-events-none" />

          {/* LCD 顶栏 */}
          <div className="flex justify-between text-[9px] font-mono tracking-wider opacity-80 border-b border-current/10 pb-1 shrink-0">
            <div className="flex gap-2">
              <span className={`${shiftActive ? 'font-bold underline' : 'opacity-20'}`}>S</span>
              <span className={`${alphaActive ? 'font-bold underline' : 'opacity-20'}`}>A</span>
              <span className={`${angleUnit === 'DEG' ? 'font-bold' : 'opacity-20'}`}>D</span>
              <span className={`${angleUnit === 'RAD' ? 'font-bold' : 'opacity-20'}`}>R</span>
            </div>
            <div className="flex gap-1 items-center">
              <span className="font-semibold text-[8px] bg-current/10 px-1 rounded">{calculatorMode}</span>
              <span>[M]</span>
            </div>
          </div>

          {/* LCD 核心显示区域 */}
          <div className="flex-1 flex flex-col justify-center relative py-1 overflow-hidden">
            {!powerOn && (
              <div className="absolute inset-0 bg-black flex items-center justify-center text-slate-800 text-xs font-mono">
                SYSTEM OFF
              </div>
            )}

            {mathError ? (
              <div className="w-full flex flex-col justify-center items-center h-full">
                <span className="text-xs font-bold tracking-wider">{mathError}</span>
                <span className="text-[9px] opacity-75 mt-1">[AC] : 取消 / [◀][▶] : 定位修改</span>
              </div>
            ) : calculatorMode === 'MENU' ? (
              <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-[10px] p-1 font-mono">
                <div>1: COMP (标准)</div>
                <div>2: BASE-N (数制)</div>
                <div>3: EQUATION (二次)</div>
                <div>4: SYSTEM (方程组)</div>
              </div>
            ) : calculatorMode === 'EQUATION' ? (
              <div className="flex flex-col h-full justify-between text-[10px] py-0.5">
                <div className="flex justify-between items-center border-b border-current/10 pb-0.5">
                  <span className="font-bold">求根模式</span>
                  <div className="flex gap-2 text-[9px]">
                    <button onClick={() => { setEqType('quad'); setEqResults(null); }} className={`px-1 rounded ${eqType === 'quad' ? 'bg-current/15' : ''}`}>二次</button>
                    <button onClick={() => { setEqType('cubic'); setEqResults(null); }} className={`px-1 rounded ${eqType === 'cubic' ? 'bg-current/15' : ''}`}>三次</button>
                  </div>
                </div>

                {!eqResults ? (
                  <div className="grid grid-cols-4 gap-1 py-1 items-center">
                    {['a','b','c','d'].slice(0, eqType === 'quad' ? 3 : 4).map(ch => (
                      <div key={ch} className="flex flex-col">
                        <span className="text-[8px]">{ch}:</span>
                        <input type="number" value={eqCoeffs[ch]} onChange={e => setEqCoeffs({...eqCoeffs, [ch]: e.target.value})} className="w-full bg-current/10 rounded px-0.5 text-center text-[10px] focus:outline-none" />
                      </div>
                    ))}
                    <button onClick={solveEquation} className="col-span-4 bg-current text-white/90 rounded py-0.5 text-[9px] font-bold mt-1 shadow-sm">计算 [=]</button>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col justify-center space-y-0.5 py-1 font-mono">
                    {Array.isArray(eqResults) ? eqResults.map((r, i) => <div key={i}>{r}</div>) : <div>{eqResults}</div>}
                    <button onClick={() => setEqResults(null)} className="text-[8px] underline opacity-70 mt-1">返回修改</button>
                  </div>
                )}
              </div>
            ) : calculatorMode === 'SYSTEM' ? (
              <div className="flex flex-col h-full justify-between text-[10px] py-0.5">
                <div className="flex justify-between items-center border-b border-current/10 pb-0.5">
                  <span className="font-bold">方程组求解</span>
                  <div className="flex gap-2 text-[9px]">
                    <button onClick={() => { setSysType('2var'); setSysResults(null); }} className={`px-1 rounded ${sysType === '2var' ? 'bg-current/15' : ''}`}>二元</button>
                    <button onClick={() => { setSysType('3var'); setSysResults(null); }} className={`px-1 rounded ${sysType === '3var' ? 'bg-current/15' : ''}`}>三元</button>
                  </div>
                </div>

                {!sysResults ? (
                  <div className="flex-1 flex flex-col justify-between py-1 overflow-y-auto max-h-[80px]">
                    {(sysType === '2var' ? [0, 1] : [0, 1, 2]).map(row => {
                      if (!sysCoeffs[row]) sysCoeffs[row] = { a: '', b: '', c: '', d: '' };
                      return (
                        <div key={row} className="flex gap-1 items-center text-[8px] mb-0.5">
                          <span>L{row+1}:</span>
                          {['a','b','c','d'].slice(0, sysType === '2var' ? 3 : 4).map(k => (
                            <input key={k} placeholder={k} type="number" value={sysCoeffs[row][k] || ''} onChange={e => {
                              const newCoeffs = [...sysCoeffs];
                              newCoeffs[row] = { ...newCoeffs[row], [k]: e.target.value };
                              setSysCoeffs(newCoeffs);
                            }} className="w-8 bg-current/10 rounded text-center focus:outline-none" />
                          ))}
                        </div>
                      );
                    })}
                    <button onClick={solveSystem} className="w-full bg-current text-white/95 rounded py-0.5 text-[9px] font-bold mt-1">计算 [=]</button>
                  </div>
                ) : (
                  <div className="flex-1 flex flex-col justify-center space-y-0.5 py-1 font-mono">
                    {Array.isArray(sysResults) ? sysResults.map((r, i) => <div key={i}>{r}</div>) : <div>{sysResults}</div>}
                    <button onClick={() => setSysResults(null)} className="text-[8px] underline opacity-70 mt-1">返回修改</button>
                  </div>
                )}
              </div>
            ) : calculatorMode === 'BASE_N' ? (
              <div className="flex flex-col h-full justify-between py-0.5 font-mono text-[10px]">
                <div className="flex justify-between items-center border-b border-current/10 pb-0.5">
                  <span>BASE-N 数制模式</span>
                  <span className="font-bold underline">{baseNMode}</span>
                </div>
                <div className="flex-1 flex flex-col justify-around py-1 text-[10px]">
                  <div className="flex justify-between"><span>DEC:</span><span>{baseNResult.DEC}</span></div>
                  <div className="flex justify-between"><span>HEX:</span><span>{baseNResult.HEX}</span></div>
                  <div className="flex justify-between"><span>BIN:</span><span className="break-all text-right">{baseNResult.BIN}</span></div>
                </div>
                <div className="text-[8px] text-right opacity-60">输入: {baseNInput || '0'}</div>
              </div>
            ) : (
              <div className="flex flex-col h-full justify-between">
                {/* 实时公式区 */}
                <div className="w-full flex justify-start items-center overflow-x-auto overflow-y-hidden h-[64px] py-1 scrollbar-none">
                  {renderInteractiveNodes(nodes, [])}
                </div>
                {/* 结果区 */}
                <div className="flex flex-col items-end border-t border-current/5 pt-0.5 shrink-0">
                  {result !== null && (
                    <div className="text-xl font-bold tracking-tight">
                      {sdMode > 0 && librariesLoaded ? (
                        <span ref={el => {
                          if (el && katexRef.current) {
                            katexRef.current.render(getFormattedResult(result, sdMode), el, { throwOnError: false });
                          }
                        }} />
                      ) : (
                        getFormattedResult(result, sdMode)
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 间隔装饰线 */}
        <div className="h-[2px] bg-slate-900 my-1.5 shrink-0 shadow-inner" />

        {/* ==========================================
            控制键盘区
            ========================================== */}
        <div className="flex-1 flex flex-col justify-between gap-1.5 min-h-0">
          
          {/* ================= 第一排控制区：侧边分栏与钻石 D-PAD ================= */}
          <div className="flex justify-between items-center gap-2 h-[85px] shrink-0">
            {/* 左侧分栏 */}
            <div className="flex flex-col gap-1.5 w-[75px] shrink-0">
              <button
                onClick={() => pressKey('SHIFT')}
                className={`flex flex-col items-center justify-center h-[36px] rounded bg-amber-500 border-b-[3px] border-amber-700 active:translate-y-[1px] active:border-b-0 transition-all ${
                  shiftActive ? 'ring-2 ring-white scale-102' : 'shadow-md'
                }`}
              >
                <span className="text-[10px] font-bold text-slate-950">SHIFT</span>
              </button>
              <button
                onClick={() => pressKey('ALPHA')}
                className={`flex flex-col items-center justify-center h-[36px] rounded bg-fuchsia-600 border-b-[3px] border-fuchsia-800 active:translate-y-[1px] active:border-b-0 transition-all ${
                  alphaActive ? 'ring-2 ring-white scale-102' : 'shadow-md'
                }`}
              >
                <span className="text-[10px] font-bold text-white">ALPHA</span>
              </button>
            </div>

            {/* 中央分栏：3x3 独立钻石方向盘布局 */}
            <div className="flex-1 flex justify-center items-center h-full">
              <div className="grid grid-cols-3 grid-rows-3 gap-1 w-[125px] h-[85px] items-center justify-items-center">
                
                {/* UP */}
                <button 
                  onClick={() => pressKey('UP')}
                  className="col-start-2 row-start-1 w-11 h-[25px] bg-slate-800 border-b-[2.5px] border-slate-950 hover:bg-slate-700 active:bg-blue-600 text-slate-200 text-xs rounded shadow flex items-center justify-center transition-all duration-100"
                  title="向上导航"
                >
                  ▲
                </button>

                {/* LEFT */}
                <button 
                  onClick={() => pressKey('LEFT')}
                  className="col-start-1 row-start-2 w-11 h-[25px] bg-slate-800 border-b-[2.5px] border-slate-950 hover:bg-slate-700 active:bg-blue-600 text-slate-200 text-xs rounded shadow flex items-center justify-center transition-all duration-100"
                  title="向左导航"
                >
                  ◀
                </button>

                {/* 中部 NAV 物理隔条 */}
                <div className="col-start-2 row-start-2 text-[8px] text-slate-500 font-bold select-none font-mono tracking-tighter">
                  NAV
                </div>

                {/* RIGHT */}
                <button 
                  onClick={() => pressKey('RIGHT')}
                  className="col-start-3 row-start-2 w-11 h-[25px] bg-slate-800 border-b-[2.5px] border-slate-950 hover:bg-slate-700 active:bg-blue-600 text-slate-200 text-xs rounded shadow flex items-center justify-center transition-all duration-100"
                  title="向右导航"
                >
                  ▶
                </button>

                {/* DOWN */}
                <button 
                  onClick={() => pressKey('DOWN')}
                  className="col-start-2 row-start-3 w-11 h-[25px] bg-slate-800 border-b-[2.5px] border-slate-950 hover:bg-slate-700 active:bg-blue-600 text-slate-200 text-xs rounded shadow flex items-center justify-center transition-all duration-100"
                  title="向下导航"
                >
                  ▼
                </button>

              </div>
            </div>

            {/* 右侧分栏 */}
            <div className="flex flex-col gap-1.5 w-[75px] shrink-0">
              <button
                onClick={() => pressKey('MODE')}
                className="flex flex-col items-center justify-center h-[36px] rounded bg-slate-800 border-b-[3px] border-slate-900 shadow-md active:translate-y-[1px] active:border-b-0 transition-all"
              >
                <span className="text-[8px] text-amber-500 font-bold leading-none mb-0.5">SETUP</span>
                <span className="text-[10px] font-bold text-slate-200">MENU</span>
              </button>
              <button
                onClick={() => pressKey('ON')}
                className="flex flex-col items-center justify-center h-[36px] rounded bg-slate-700 border-b-[3px] border-slate-850 active:translate-y-[1px] active:border-b-0 transition-all shadow-md relative"
              >
                <div className="absolute top-1 right-1 w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping opacity-60" />
                <span className="text-[10px] font-bold text-emerald-400">ON</span>
              </button>
            </div>
          </div>

          {/* ================= 第二排：高级数学模板指令排 ================= */}
          <div className="grid grid-cols-6 gap-1 shrink-0">
            {[
              { label: 'frac', key: 'frac', text: '■/□', shift: 'a b/c' },
              { label: 'sqrt', key: 'sqrt', text: '√', shift: '∛' },
              { label: 'x^y', key: 'x^y', text: 'x■', shift: 'd/dx' },
              { label: 'x^2', key: 'x^2', text: 'x²', shift: 'x³' },
              { label: 'log', key: 'log(', text: 'log', shift: 'log_a' },
              { label: 'ln', key: 'ln(', text: 'ln', shift: 'e^x' }
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center">
                <span className="text-[7px] text-amber-500 font-semibold mb-0.5 truncate">{item.shift}</span>
                <button onClick={() => pressKey(item.key)} className="w-full h-8 bg-slate-800 rounded border-b-2 border-slate-950 text-slate-200 text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center font-semibold shadow">
                  {item.text}
                </button>
              </div>
            ))}
          </div>

          {/* ================= 第三排：变量与高阶三角组件 ================= */}
          <div className="grid grid-cols-6 gap-1 shrink-0">
            {[
              { label: 'neg', key: '(-)', text: '(-)', alpha: 'A' },
              { label: 'deg', key: ',,,', text: '.,,,', alpha: 'B' },
              { label: 'sin', key: 'sin(', text: 'sin', shift: 'sin⁻¹' },
              { label: 'cos', key: 'cos(', text: 'cos', shift: 'cos⁻¹' },
              { label: 'tan', key: 'tan(', text: 'tan', shift: 'tan⁻¹' },
              { label: 'sto', key: 'RCL', text: 'RCL', shift: 'STO' }
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center">
                <span className="text-[7px] text-amber-500 font-semibold mb-0.5 truncate">{item.shift || (item.alpha ? 'ALPHA' : '\u00A0')}</span>
                <button onClick={() => pressKey(item.key)} className="w-full h-8 bg-slate-800 rounded border-b-2 border-slate-950 text-slate-200 text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center font-semibold shadow">
                  {item.text}
                </button>
              </div>
            ))}
          </div>

          {/* ================= 第四排：括号变量与 S-D 切换 ================= */}
          <div className="grid grid-cols-6 gap-1 shrink-0">
            {[
              { label: 'X', key: 'X', text: 'X', alpha: 'X' },
              { label: 'Y', key: 'Y', text: 'Y', alpha: 'Y' },
              { label: 'lparen', key: '(', text: '(' },
              { label: 'rparen', key: ')', text: ')' },
              { label: 'sd', key: 'S<=>D', text: 'S⇔D', shift: 'ab⇔dc' },
              { label: 'mplus', key: 'M+', text: 'M+', shift: 'M-' }
            ].map(item => (
              <div key={item.label} className="flex flex-col items-center">
                <span className="text-[7px] text-amber-500 font-semibold mb-0.5 truncate">{item.shift || (item.alpha ? 'ALPHA' : '\u00A0')}</span>
                <button onClick={() => pressKey(item.key)} className="w-full h-8 bg-slate-800 rounded border-b-2 border-slate-950 text-slate-200 text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center font-semibold shadow">
                  {item.text}
                </button>
              </div>
            ))}
          </div>

          {/* ================= 第五排：主数字键盘 ================= */}
          <div className="flex-1 grid grid-cols-5 gap-1.5 py-1 min-h-[160px]">
            <button onClick={() => pressKey('7')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">7</button>
            <button onClick={() => pressKey('8')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">8</button>
            <button onClick={() => pressKey('9')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">9</button>
            <button onClick={() => pressKey('DEL')} className="rounded-lg bg-red-500 border-b-[4px] border-red-800 text-white font-bold text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">DEL</button>
            <button onClick={() => pressKey('AC')} className="rounded-lg bg-red-500 border-b-[4px] border-red-800 text-white font-bold text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">AC</button>

            <button onClick={() => pressKey('4')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">4</button>
            <button onClick={() => pressKey('5')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">5</button>
            <button onClick={() => pressKey('6')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">6</button>
            <button onClick={() => pressKey('*')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">×</button>
            <button onClick={() => pressKey('/')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">÷</button>

            <button onClick={() => pressKey('1')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">1</button>
            <button onClick={() => pressKey('2')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">2</button>
            <button onClick={() => pressKey('3')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">3</button>
            <button onClick={() => pressKey('+')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">+</button>
            <button onClick={() => pressKey('-')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">-</button>

            <button onClick={() => pressKey('0')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">0</button>
            <button onClick={() => pressKey('.')} className="rounded-lg bg-slate-100 border-b-[4px] border-slate-400 text-slate-950 font-bold text-lg active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">.</button>
            <button onClick={() => pressKey('pi')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-semibold text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">EXP</button>
            <button onClick={() => pressKey('Ans')} className="rounded-lg bg-slate-800 border-b-[4px] border-slate-950 text-slate-200 font-bold text-xs active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">Ans</button>
            <button onClick={() => pressKey('=')} className="rounded-lg bg-slate-300 border-b-[4px] border-slate-500 text-slate-950 font-bold text-xl active:translate-y-0.5 active:border-b-0 flex items-center justify-center shadow">=</button>
          </div>

        </div>

      </div>

      {/* ==========================================
          抽屉式二级侧边隐秘菜单
          ========================================== */}
      {isMenuOpen && (
        <div 
          onClick={() => setIsMenuOpen(false)}
          className="fixed inset-0 bg-black/60 backdrop-blur-sm z-40 transition-opacity duration-300"
        />
      )}

      {/* 侧滑抽屉面板 */}
      <div className={`fixed top-0 right-0 h-full w-[310px] bg-slate-900 border-l border-slate-800 shadow-2xl z-50 flex flex-col justify-between transition-transform duration-300 ease-out transform ${
        isMenuOpen ? 'translate-x-0' : 'translate-x-full'
      }`}>
        
        <div className="p-4 border-b border-slate-800">
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-sm font-bold tracking-wider text-blue-400">高级功能面板</h2>
            <button 
              onClick={() => setIsMenuOpen(false)}
              className="text-xs bg-slate-800 hover:bg-slate-700 px-2.5 py-1 rounded border border-slate-700"
            >
              关闭 ✕
            </button>
          </div>

          <div className="flex gap-1.5 text-xs">
            {['history', 'formulas', 'variables', 'guide'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                className={`flex-1 py-1 text-center rounded transition font-medium ${
                  activeTab === tab ? 'bg-blue-600 text-white shadow-md' : 'text-slate-400 hover:text-white bg-slate-950/40'
                }`}
              >
                {tab === 'history' ? '历史' : tab === 'formulas' ? '公式' : tab === 'variables' ? '变量' : '指南'}
              </button>
            ))}
          </div>
        </div>

        {/* 侧边栏内容滑动区 */}
        <div className="flex-1 p-4 overflow-y-auto space-y-3 scrollbar-none">
          
          {/* 1. 历史 */}
          {activeTab === 'history' && (
            history.length === 0 ? (
              <div className="text-center text-slate-500 py-12 text-xs">
                暂无历史记录。
              </div>
            ) : (
              <div className="space-y-2">
                {history.map((h, idx) => (
                  <div 
                    key={idx} 
                    onClick={() => loadFormulaPreset(h.nodes)}
                    className="p-2.5 bg-slate-950/80 border border-slate-800 hover:border-blue-500 rounded-lg cursor-pointer transition flex flex-col justify-between"
                  >
                    <div className="text-xs font-mono opacity-80 truncate" ref={el => {
                      if (el) {
                        if (librariesLoaded && katexRef.current) {
                          katexRef.current.render(h.formula, el, { throwOnError: false });
                        } else {
                          el.textContent = compileToText(h.nodes, []);
                        }
                      }
                    }} />
                    <div className="text-right font-bold text-blue-400 text-xs mt-1">
                      = {h.value}
                    </div>
                  </div>
                ))}
                <button 
                  onClick={() => setHistory([])}
                  className="w-full py-1 border border-slate-800 text-[10px] text-rose-400 hover:bg-rose-500/10 rounded transition"
                >
                  清空历史
                </button>
              </div>
            )
          )}

          {/* 2. 公式库 Presets */}
          {activeTab === 'formulas' && (
            <div className="space-y-2.5 text-xs">
              <span className="text-[10px] text-slate-500 block mb-1">点击一键注入公式进行计算：</span>
              
              <div 
                onClick={() => loadFormulaPreset([
                  { type: 'frac', num: ['-', 'B', '+', { type: 'sqrt', body: [{ type: 'power', exp: ['2'], base: [] }, 'B', '-', '4', '*', 'A', '*', 'C'] }], den: ['2', '*', 'A'] }
                ])}
                className="p-2.5 bg-slate-950/80 border border-slate-800 hover:border-emerald-500 rounded-lg cursor-pointer transition"
              >
                <div className="text-[9px] text-slate-500 mb-0.5">一元二次求根公式</div>
                <div className="font-mono text-xs text-slate-200" ref={el => { if (el) { if (librariesLoaded && katexRef.current) katexRef.current.render("x = \\frac{-b + \\sqrt{b^2 - 4ac}}{2a}", el); else el.textContent = "x = (-b + √(b² - 4ac)) / 2a"; } }} />
              </div>

              <div 
                onClick={() => loadFormulaPreset([
                  { type: 'integral', lower: ['0'], upper: ['pi'], body: [{ type: 'func', name: 'sin', body: ['X'] }] }
                ])}
                className="p-2.5 bg-slate-950/80 border border-slate-800 hover:border-emerald-500 rounded-lg cursor-pointer transition"
              >
                <div className="text-[9px] text-slate-500 mb-0.5">正弦定积分 (COMP)</div>
                <div className="font-mono text-xs text-slate-200" ref={el => { if (el) { if (librariesLoaded && katexRef.current) katexRef.current.render("\\int_{0}^{\\pi} \\sin\\left(x\\right) \\, dx", el); else el.textContent = "∫[0, π] sin(x) dx"; } }} />
              </div>

              <div 
                onClick={() => loadFormulaPreset([
                  { type: 'frac', num: ['1'], den: ['2'] }, 'M', '*', { type: 'power', exp: ['2'], base: [] }, 'V'
                ])}
                className="p-2.5 bg-slate-950/80 border border-slate-800 hover:border-emerald-500 rounded-lg cursor-pointer transition"
              >
                <div className="text-[9px] text-slate-500 mb-0.5">动能定律公式</div>
                <div className="font-mono text-xs text-slate-200" ref={el => { if (el) { if (librariesLoaded && katexRef.current) katexRef.current.render("E_k = \\frac{1}{2}mv^2", el); else el.textContent = "Ek = 1/2 * m * v²"; } }} />
              </div>
            </div>
          )}

          {/* 3. 存储变量 */}
          {activeTab === 'variables' && (
            <div className="space-y-2">
              <div className="text-[10px] text-slate-400 mb-2 leading-relaxed bg-slate-950 p-2 rounded border border-slate-850">
                <b>如何将数字存入变量？</b><br />
                1. 算得任意数字结果后；<br />
                2. 依次按 <span className="bg-amber-500 text-slate-950 px-1 rounded font-bold">SHIFT</span> + <span className="bg-slate-800 px-1 rounded">RCL</span> (此时屏幕提示 STO);<br />
                3. 再按对应变量字母键 (如 <span className="bg-slate-800 px-1 rounded">(-)</span> 对应 A)，即完成存储。
              </div>
              <div className="grid grid-cols-2 gap-1.5 font-mono text-xs">
                {Object.entries(variables).map(([name, val]) => (
                  <div key={name} className="p-2 bg-slate-950 border border-slate-850 rounded flex justify-between items-center">
                    <span className="font-bold text-fuchsia-400">{name}:</span>
                    <span className="text-slate-300 truncate select-all">{val}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. 说明书 */}
          {activeTab === 'guide' && (
            <div className="space-y-2 text-xs text-slate-300 leading-relaxed font-mono">
              <h4 className="font-bold text-white border-b border-slate-800 pb-1">大屏触碰优化说明：</h4>
              <p className="text-slate-400">
                ● <b>无极光标定位：</b>您可以直接触摸屏幕上的任何字符。液晶屏中内置的高灵敏触摸格栅会将纯正不闪烁的蓝色指针定位在您所触摸的位置。<br />
                ● <b>高阶函数结构化：</b><br />
                - 点击 `sin`, `cos` 等按键时，会在屏幕上自动生成 `sin( [游标] )` 的经典括号对。
              </p>
            </div>
          )}

        </div>

        {/* 侧边栏尾部 */}
        <div className="p-4 border-t border-slate-800 text-[10px] text-slate-500 flex justify-between bg-slate-950">
          <span>模式: {calculatorMode}</span>
          <span>渲染器：智能RTDE多触点引擎</span>
        </div>

      </div>

    </div>
  );
}