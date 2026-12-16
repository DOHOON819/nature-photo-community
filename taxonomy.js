/* One visual vocabulary for the reference guide, personal pages and channels. */
const icons={
 flowering:'flower',conifers:'conifer',ferns:'fern',mosses:'moss',
 mammals:'paw',reptiles:'lizard',birds:'bird',amphibians:'frog',fish:'fish',
 insects:'insect',arachnids:'spider',molluscs:'snail',fungi:'mushroom',
 Plants:'leaf',Animals:'paw',Mammals:'paw',Reptiles:'lizard',Birds:'bird',
 Amphibians:'frog',Fish:'fish',Insects:'insect',Fungi:'mushroom'
};
export const groupIcon=group=>Object.hasOwn(icons,group)?icons[group]:'grid';
