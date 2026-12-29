import Lottie from 'react-lottie';
import animationData from './media/logo/Animation - 1724149129719.json';
const Loading = () => {
  return (
    <div>
      <Lottie
        width="60vw"
        height="80vh"
        options={{ loop: true, animationData: animationData }}
      />
    </div>
  );
};

export default Loading;
